import { z } from "zod";

// Validate environment variables at startup, so a missing value fails loudly.
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  ANALYTICS_PORT: z.coerce.number().int().positive().default(4001),
  // Must be different for each copy of this service, and stay the same after restart
  CONSUMER_NAME: z.string().default("analytics-1"),
});

export const config = schema.parse(process.env);
