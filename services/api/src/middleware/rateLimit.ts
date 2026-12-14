import { NextFunction, Request, Response } from "express";
import { config } from "../config";
import { redis } from "../redis";

// Fixed-window rate limit per user: at most RATE_LIMIT_MAX requests per window.
// Must run after requireAuth.
export async function rateLimit(_req: Request, res: Response, next: NextFunction) {
  const key = `ratelimit:links:${res.locals.userId}`;
  let count: number;
  let secondsLeft: number;

  try {
    // MULTI runs these together. "NX" sets the expiry only on the first request.
    const replies = await redis
      .multi()
      .incr(key)
      .expire(key, config.RATE_LIMIT_WINDOW_SECONDS, "NX")
      .ttl(key)
      .exec();
    count = Number(replies[0]);
    secondsLeft = Number(replies[2]);
  } catch (err) {
    // Fail open: if Redis is down, allow the request instead of blocking everyone
    console.error("Rate limiter skipped:", (err as Error).message);
    next();
    return;
  }

  if (count > config.RATE_LIMIT_MAX) {
    res.set("Retry-After", String(secondsLeft));
    res.status(429).json({ error: `Too many requests. Try again in ${secondsLeft} seconds.` });
    return;
  }

  next();
}
