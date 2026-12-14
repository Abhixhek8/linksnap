import express, { NextFunction, Request, Response } from "express";
import { prisma } from "./db";
import { redis } from "./redis";

export const app = express();

app.get("/health", async (_req, res) => {
  const [db, cache] = await Promise.allSettled([prisma.$queryRaw`SELECT 1`, redis.ping()]);
  const ok = db.status === "fulfilled" && cache.status === "fulfilled";

  res.status(ok ? 200 : 503).json({
    service: "analytics",
    postgres: db.status === "fulfilled" ? "up" : "down",
    redis: cache.status === "fulfilled" ? "up" : "down",
  });
});

// Any route not matched above
app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Express 5 sends errors thrown in async handlers here.
// It must have 4 arguments, otherwise Express treats it as a normal middleware.
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  // If part of the response was already sent, let Express close the connection
  if (res.headersSent) {
    next(err);
    return;
  }
  res.status(500).json({ error: "Internal server error" });
});
