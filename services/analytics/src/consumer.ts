import { setTimeout as sleep } from "node:timers/promises";
import { config } from "./config";
import { processClick } from "./processClick";
import { redis } from "./redis";

const STREAM = "clicks"; // must match the api service
const GROUP = "analytics";

// Reading with BLOCK ties up a connection, so the consumer gets its own
const reader = redis.duplicate();
reader.on("error", (err: Error) => console.error("Redis error:", err.message));

let running = true;

async function createGroup() {
  try {
    // "0" = start from the oldest entry. MKSTREAM creates the stream if missing.
    await reader.xGroupCreate(STREAM, GROUP, "0", { MKSTREAM: true });
  } catch (err) {
    // BUSYGROUP means the group already exists, which is fine
    if (!(err as Error).message.startsWith("BUSYGROUP")) throw err;
  }
}

export async function runConsumer() {
  await reader.connect();

  // "0" reads events given to us earlier but never acknowledged.
  // ">" reads new events.
  let readFrom = "0";
  let groupReady = false;

  while (running) {
    try {
      if (!groupReady) {
        await createGroup();
        groupReady = true;
      }

      const reply = await reader.xReadGroup(
        GROUP,
        config.CONSUMER_NAME,
        { key: STREAM, id: readFrom },
        { COUNT: 100, BLOCK: 2000 },
      );
      const messages = reply?.[0]?.messages ?? [];

      if (readFrom === "0" && messages.length === 0) {
        readFrom = ">"; // nothing left over, move on to new events
        continue;
      }

      for (const message of messages) {
        if (!message) continue;
        await processClick(message.id, message.message);
        await reader.xAck(STREAM, GROUP, message.id);
      }
    } catch (err) {
      console.error("Consumer error, retrying:", (err as Error).message);
      readFrom = "0"; // retry what we did not acknowledge
      groupReady = false;
      await sleep(1000);
    }
  }

  reader.destroy();
}

export function stopConsumer() {
  running = false;
}
