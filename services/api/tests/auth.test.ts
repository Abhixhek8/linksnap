import { Prisma } from "@prisma/client";
import bcrypt from "bcrypt";
import request from "supertest";
import { app } from "../src/app";
import { prisma } from "../src/db";

// Fake database and Redis: these tests need no running servers
jest.mock("../src/db", () => ({ prisma: { user: { create: jest.fn(), findUnique: jest.fn() } } }));
jest.mock("../src/redis", () => ({ redis: {} }));

const createUser = prisma.user.create as jest.Mock;
const findUser = prisma.user.findUnique as jest.Mock;

const credentials = { email: "a@example.com", password: "password123" };

describe("POST /api/auth/register", () => {
  it("stores a bcrypt hash, not the password, and returns a token", async () => {
    createUser.mockResolvedValue({ id: "u1", email: credentials.email });

    const res = await request(app).post("/api/auth/register").send(credentials);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    const saved = createUser.mock.calls[0][0].data;
    expect(saved.passwordHash).not.toBe(credentials.password);
    expect(await bcrypt.compare(credentials.password, saved.passwordHash)).toBe(true);
  });

  it("returns 409 for an email that already exists", async () => {
    createUser.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("duplicate", { code: "P2002", clientVersion: "7" }),
    );
    const res = await request(app).post("/api/auth/register").send(credentials);
    expect(res.status).toBe(409);
  });

  it("returns 400 for a short password", async () => {
    const res = await request(app).post("/api/auth/register").send({ ...credentials, password: "short" });
    expect(res.status).toBe(400);
    expect(createUser).not.toHaveBeenCalled();
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await request(app).post("/api/auth/register").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  const passwordHash = bcrypt.hashSync(credentials.password, 4);

  it("returns a token for the right password", async () => {
    findUser.mockResolvedValue({ id: "u1", email: credentials.email, passwordHash });
    const res = await request(app).post("/api/auth/login").send(credentials);
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it("gives the same 401 for a wrong password and an unknown email", async () => {
    findUser.mockResolvedValue({ id: "u1", email: credentials.email, passwordHash });
    const wrong = await request(app).post("/api/auth/login").send({ ...credentials, password: "nope12345" });

    findUser.mockResolvedValue(null);
    const unknown = await request(app).post("/api/auth/login").send(credentials);

    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });
});

describe("protected routes", () => {
  it("rejects a missing or invalid token", async () => {
    expect((await request(app).get("/api/links")).status).toBe(401);
    const res = await request(app).get("/api/links").set("Authorization", "Bearer not-a-token");
    expect(res.status).toBe(401);
  });
});
