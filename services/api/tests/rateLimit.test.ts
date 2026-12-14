import request from "supertest";
import { app } from "../src/app";
import { prisma } from "../src/db";
import { signToken } from "../src/middleware/auth";
import { redis } from "../src/redis";

jest.mock("../src/db", () => ({ prisma: { link: { create: jest.fn() } } }));
jest.mock("../src/redis", () => ({ redis: { multi: jest.fn() } }));

// A tiny in-memory stand-in for INCR + EXPIRE + TTL
const counters = new Map<string, number>();
function fakeMulti() {
  let key = "";
  const chain = {
    incr(name: string) {
      key = name;
      return chain;
    },
    expire: () => chain,
    ttl: () => chain,
    async exec() {
      const count = (counters.get(key) ?? 0) + 1;
      counters.set(key, count);
      return [count, 1, 42];
    },
  };
  return chain;
}

const multi = redis.multi as jest.Mock;
(prisma.link.create as jest.Mock).mockResolvedValue({ id: "l1", code: "abc1234" });

const create = (userId: string) =>
  request(app)
    .post("/api/links")
    .set("Authorization", `Bearer ${signToken(userId)}`)
    .send({ url: "https://example.com" });

beforeEach(() => {
  counters.clear();
  multi.mockImplementation(fakeMulti);
});

describe("rate limit on link creation (limit is 3 in tests)", () => {
  it("allows 3 requests and blocks the 4th with Retry-After", async () => {
    for (let i = 0; i < 3; i++) {
      expect((await create("u1")).status).toBe(201);
    }
    const blocked = await create("u1");
    expect(blocked.status).toBe(429);
    expect(blocked.headers["retry-after"]).toBe("42");
  });

  it("counts each user separately", async () => {
    for (let i = 0; i < 4; i++) await create("u1");
    expect((await create("u2")).status).toBe(201);
  });

  it("allows requests when Redis is down (fail open)", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    multi.mockImplementation(() => {
      throw new Error("down");
    });
    expect((await create("u1")).status).toBe(201);
  });
});
