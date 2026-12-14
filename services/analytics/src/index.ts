import { app } from "./app";
import { config } from "./config";
import { runConsumer, stopConsumer } from "./consumer";
import { prisma } from "./db";
import { redis } from "./redis";

// Connect in the background; the client retries on its own.
redis.connect().catch((err: Error) => console.error("Redis connect failed:", err.message));

const consumer = runConsumer().catch((err: Error) => {
  console.error("Consumer stopped:", err.message);
  process.exit(1); // Docker restarts the container
});

const server = app.listen(config.ANALYTICS_PORT, () => {
  console.log(`analytics service listening on port ${config.ANALYTICS_PORT}`);
});

// Docker sends SIGTERM on "docker compose down". Finish current work, then exit.
async function shutdown() {
  stopConsumer();
  await consumer;
  server.close();
  await prisma.$disconnect();
  redis.destroy();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
