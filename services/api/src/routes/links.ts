import { Link, Prisma } from "@prisma/client";
import { Request, Response, Router } from "express";
import { z } from "zod";
import { config } from "../config";
import { prisma } from "../db";
import { removeCachedLink } from "../linkCache";
import { requireAuth } from "../middleware/auth";
import { rateLimit } from "../middleware/rateLimit";
import { CODE_PATTERN, generateCode, RESERVED_CODES } from "../shortCode";

// Only http and https, so nobody can store a "javascript:" link
const url = z.url({ protocol: /^https?$/, error: "Enter a valid http or https URL" }).max(2048);

const expiresAt = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .refine((date) => date > new Date(), "Expiry must be in the future");

const createSchema = z.object({
  url,
  alias: z
    .string()
    .regex(CODE_PATTERN, "Alias: 3 to 32 letters, numbers, - or _")
    .refine((value) => !RESERVED_CODES.has(value), "This alias is reserved")
    .optional(),
  expiresAt: expiresAt.optional(),
});

// null removes the expiry date
const updateSchema = z.object({ url: url.optional(), expiresAt: expiresAt.nullable().optional() });

function toResponse(link: Link, totalClicks = 0) {
  return {
    id: link.id,
    code: link.code,
    shortUrl: `${config.PUBLIC_URL}/${link.code}`,
    originalUrl: link.originalUrl,
    expiresAt: link.expiresAt,
    createdAt: link.createdAt,
    totalClicks,
  };
}

// Returns the link only if it belongs to the logged-in user, otherwise sends 404
async function findOwnLink(req: Request, res: Response): Promise<Link | null> {
  const link = await prisma.link.findFirst({
    where: { id: String(req.params.id), userId: res.locals.userId },
  });
  if (!link) res.status(404).json({ error: "Link not found" });
  return link;
}

export const linksRouter = Router();

// Every route below needs a logged-in user
linksRouter.use(requireAuth);

linksRouter.post("/", rateLimit, async (req, res) => {
  const body = createSchema.parse(req.body);

  // A random code can collide with an existing one. The unique index catches
  // that, and we simply try another code.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const link = await prisma.link.create({
        data: {
          code: body.alias ?? generateCode(),
          originalUrl: body.url,
          expiresAt: body.expiresAt,
          userId: res.locals.userId,
        },
      });
      res.status(201).json(toResponse(link));
      return;
    } catch (err) {
      const duplicate = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
      if (!duplicate) throw err;
      if (body.alias) {
        res.status(409).json({ error: "This alias is already taken" });
        return;
      }
    }
  }

  throw new Error("Could not generate a unique code");
});

linksRouter.get("/", async (_req, res) => {
  const links = await prisma.link.findMany({
    where: { userId: res.locals.userId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  // One query for all the totals, instead of one query per link
  const totals = await prisma.dailyClick.groupBy({
    by: ["linkId"],
    where: { linkId: { in: links.map((link) => link.id) } },
    _sum: { count: true },
  });
  const clicks = new Map(totals.map((row) => [row.linkId, row._sum.count ?? 0]));

  res.json(links.map((link) => toResponse(link, clicks.get(link.id) ?? 0)));
});

linksRouter.patch("/:id", async (req, res) => {
  const body = updateSchema.parse(req.body);
  const link = await findOwnLink(req, res);
  if (!link) return;

  const updated = await prisma.link.update({
    where: { id: link.id },
    data: { originalUrl: body.url, expiresAt: body.expiresAt },
  });
  // Delete the cached copy, so the next redirect reads the new value
  await removeCachedLink(link.code);
  res.json(toResponse(updated));
});

linksRouter.delete("/:id", async (req, res) => {
  const link = await findOwnLink(req, res);
  if (!link) return;

  await prisma.link.delete({ where: { id: link.id } });
  await removeCachedLink(link.code);
  res.status(204).end();
});

linksRouter.get("/:id/stats", async (req, res) => {
  const link = await findOwnLink(req, res);
  if (!link) return;

  const linkId = link.id;
  const firstDay = new Date();
  firstDay.setUTCHours(0, 0, 0, 0);
  firstDay.setUTCDate(firstDay.getUTCDate() - 29); // today plus the 29 days before

  const [total, daily, referrers, browsers, devices] = await Promise.all([
    prisma.dailyClick.aggregate({ where: { linkId }, _sum: { count: true } }),
    prisma.dailyClick.findMany({
      where: { linkId, date: { gte: firstDay } },
      orderBy: { date: "asc" },
    }),
    prisma.referrerStat.findMany({ where: { linkId }, orderBy: { count: "desc" }, take: 5 }),
    prisma.deviceStat.groupBy({ by: ["browser"], where: { linkId }, _sum: { count: true } }),
    prisma.deviceStat.groupBy({ by: ["device"], where: { linkId }, _sum: { count: true } }),
  ]);

  res.json({
    totalClicks: total._sum.count ?? 0,
    clicksPerDay: daily.map((row) => ({ date: row.date.toISOString().slice(0, 10), count: row.count })),
    referrers: referrers.map((row) => ({ name: row.referrer, count: row.count })),
    browsers: browsers.map((row) => ({ name: row.browser, count: row._sum.count ?? 0 })),
    devices: devices.map((row) => ({ name: row.device, count: row._sum.count ?? 0 })),
  });
});
