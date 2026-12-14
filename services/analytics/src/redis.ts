import { createClient } from "redis";
import { config } from "./config";

export const redis = createClient({
  url: config.REDIS_URL,
  // If Redis is down, fail commands at once instead of queueing them forever.
  disableOfflineQueue: true,
});

// Without this listener, a Redis connection error would crash the process.
redis.on("error", (err: Error) => {
  console.error("Redis error:", err.message);
});
