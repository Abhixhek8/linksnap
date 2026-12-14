import { z } from "zod";

// Validate environment variables at startup, so a missing value fails loudly.
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  API_PORT: z.coerce.number().int().positive().default(4000),
  // Base address used to build short links, without a trailing slash
  PUBLIC_URL: z.string().default("http://localhost:4000"),
  // The browser origin allowed to call this API from another port or domain
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().int().positive().default(60),
});

export const config = schema.parse(process.env);
