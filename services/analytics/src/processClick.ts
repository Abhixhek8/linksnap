import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./db";
import { parseReferrer, parseUserAgent } from "./parse";

const eventSchema = z.object({
  linkId: z.string().min(1),
  clickedAt: z.iso.datetime(),
  referrer: z.string(),
  userAgent: z.string(),
});

// Adds one click to the counters. Returning normally means "safe to acknowledge".
// Throwing means "try this event again".
export async function processClick(eventId: string, fields: unknown): Promise<void> {
  const parsed = eventSchema.safeParse(fields);
  if (!parsed.success) {
    console.error("Skipping invalid event", eventId);
    return;
  }

  // A stream can deliver the same event twice (for example after a crash)
  if (await prisma.processedEvent.findUnique({ where: { id: eventId } })) return;

  const { linkId, clickedAt, referrer, userAgent } = parsed.data;
  const date = new Date(clickedAt.slice(0, 10)); // the UTC day
  const source = parseReferrer(referrer);
  const { browser, device } = parseUserAgent(userAgent);

  try {
    // One transaction: either all four writes happen, or none do
    await prisma.$transaction([
      prisma.processedEvent.create({ data: { id: eventId } }),
      prisma.dailyClick.upsert({
        where: { linkId_date: { linkId, date } },
        create: { linkId, date, count: 1 },
        update: { count: { increment: 1 } },
      }),
      prisma.referrerStat.upsert({
        where: { linkId_referrer: { linkId, referrer: source } },
        create: { linkId, referrer: source, count: 1 },
        update: { count: { increment: 1 } },
      }),
      prisma.deviceStat.upsert({
        where: { linkId_browser_device: { linkId, browser, device } },
        create: { linkId, browser, device, count: 1 },
        update: { count: { increment: 1 } },
      }),
    ]);
  } catch (err) {
    // P2003 = foreign key failed: the link was deleted after the click
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") return;
    throw err;
  }
}
