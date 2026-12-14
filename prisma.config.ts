import { defineConfig } from "prisma/config";

// Prisma 7 does not read .env by itself, so load it here if the file exists.
// (Inside Docker there is no .env file; variables come from docker-compose.)
try {
  process.loadEnvFile();
} catch {
  // no .env file
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL },
});
