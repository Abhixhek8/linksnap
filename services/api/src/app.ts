import cors from "cors";
import express, { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import { z } from "zod";
import { config } from "./config";
import { prisma } from "./db";
import { redis } from "./redis";
import { authRouter } from "./routes/auth";
import { linksRouter } from "./routes/links";
import { redirectRouter } from "./routes/redirect";

export const app = express();

app.use(helmet()); // sets safe HTTP response headers
app.use(cors({ origin: config.CORS_ORIGIN }));
app.use(express.json({ limit: "10kb" }));

app.get("/health", async (_req, res) => {
  const [db, cache] = await Promise.allSettled([prisma.$queryRaw`SELECT 1`, redis.ping()]);
  const ok = db.status === "fulfilled" && cache.status === "fulfilled";

  res.status(ok ? 200 : 503).json({
    service: "api",
    postgres: db.status === "fulfilled" ? "up" : "down",
    redis: cache.status === "fulfilled" ? "up" : "down",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/links", linksRouter);
// Last, because "/:code" matches any single-segment path
app.use(redirectRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Express 5 sends errors thrown in async handlers here.
// It must have 4 arguments, otherwise Express treats it as a normal middleware.
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof z.ZodError) {
    res.status(400).json({ error: err.issues[0].message });
    return;
  }

  // express.json() errors (bad JSON, body too large) carry a 4xx status
  const status = (err as { status?: number }).status;
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ error: "Invalid request body" });
    return;
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});
