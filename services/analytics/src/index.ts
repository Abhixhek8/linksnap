import { app } from "./app";
import { config } from "./config";
import { prisma } from "./db";
import { redis } from "./redis";

// Connect in the background; the client retries on its own.
redis.connect().catch((err: Error) => console.error("Redis connect failed:", err.message));

const server = app.listen(config.ANALYTICS_PORT, () => {
  console.log(`analytics service listening on port ${config.ANALYTICS_PORT}`);
});

// Docker sends SIGTERM on "docker compose down". Finish open requests, then exit.
function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    redis.destroy();
    process.exit(0);
  });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
