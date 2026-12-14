import request from "supertest";
import { app } from "../src/app";
import { prisma } from "../src/db";
import { redis } from "../src/redis";

jest.mock("../src/db", () => ({ prisma: { link: { findUnique: jest.fn() } } }));
jest.mock("../src/redis", () => ({ redis: { get: jest.fn(), set: jest.fn(), xAdd: jest.fn() } }));

const findLink = prisma.link.findUnique as jest.Mock;
const cacheGet = redis.get as jest.Mock;
const cacheSet = redis.set as jest.Mock;
const addEvent = redis.xAdd as jest.Mock;

const row = { id: "l1", originalUrl: "https://example.com/page", expiresAt: null };

beforeEach(() => {
  cacheGet.mockResolvedValue(null);
  cacheSet.mockResolvedValue("OK");
  addEvent.mockResolvedValue("1-0");
});

describe("GET /:code", () => {
  it("on a cache hit redirects without touching the database", async () => {
    cacheGet.mockResolvedValue(JSON.stringify({ id: "l1", url: row.originalUrl }));

    const res = await request(app).get("/abc1234");

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe(row.originalUrl);
    expect(findLink).not.toHaveBeenCalled();
  });

  it("on a cache miss reads the database and fills the cache with a TTL", async () => {
    findLink.mockResolvedValue(row);

    const res = await request(app).get("/abc1234");

    expect(res.status).toBe(302);
    expect(cacheSet).toHaveBeenCalledWith("link:abc1234", JSON.stringify({ id: "l1", url: row.originalUrl }), {
      expiration: { type: "EX", value: 3600 },
    });
  });

  it("uses a shorter TTL for a link that expires soon", async () => {
    findLink.mockResolvedValue({ ...row, expiresAt: new Date(Date.now() + 60_000) });

    await request(app).get("/abc1234");

    const ttl = cacheSet.mock.calls[0][2].expiration.value;
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60);
  });

  it("publishes a click event with referrer and user agent", async () => {
    findLink.mockResolvedValue(row);

    await request(app).get("/abc1234").set("Referer", "https://google.com/").set("User-Agent", "test-agent");

    expect(addEvent).toHaveBeenCalledWith(
      "clicks",
      "*",
      expect.objectContaining({ linkId: "l1", referrer: "https://google.com/", userAgent: "test-agent" }),
      expect.anything(),
    );
  });

  it("returns 404 for an unknown code", async () => {
    findLink.mockResolvedValue(null);
    const res = await request(app).get("/missing");
    expect(res.status).toBe(404);
    expect(addEvent).not.toHaveBeenCalled();
  });

  it("returns 410 for an expired link and does not cache it", async () => {
    findLink.mockResolvedValue({ ...row, expiresAt: new Date(Date.now() - 1000) });
    const res = await request(app).get("/abc1234");
    expect(res.status).toBe(410);
    expect(cacheSet).not.toHaveBeenCalled();
  });

  it("does not query anything for an impossible code", async () => {
    const res = await request(app).get("/favicon.ico");
    expect(res.status).toBe(404);
    expect(cacheGet).not.toHaveBeenCalled();
    expect(findLink).not.toHaveBeenCalled();
  });

  it("still redirects from the database when Redis is down", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    cacheGet.mockRejectedValue(new Error("down"));
    cacheSet.mockRejectedValue(new Error("down"));
    addEvent.mockRejectedValue(new Error("down"));
    findLink.mockResolvedValue(row);

    const res = await request(app).get("/abc1234");

    expect(res.status).toBe(302);
  });
});
