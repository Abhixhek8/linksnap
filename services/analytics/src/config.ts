import { z } from "zod";

// Validate environment variables at startup, so a missing value fails loudly.
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  ANALYTICS_PORT: z.coerce.number().int().positive().default(4001),
});

export const config = schema.parse(process.env);
