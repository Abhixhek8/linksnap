import { Router } from "express";
import { publishClick } from "../clickEvents";
import { prisma } from "../db";
import { cacheLink, getCachedLink } from "../linkCache";
import { CODE_PATTERN } from "../shortCode";

export const redirectRouter = Router();

redirectRouter.get("/:code", async (req, res) => {
  const code = String(req.params.code);
  const notFound = () => res.status(404).json({ error: "Short link not found" });

  // Skip Redis and the database for paths that can never be a code
  if (!CODE_PATTERN.test(code)) {
    notFound();
    return;
  }

  // Cache-aside: look in Redis first, then the database, then fill Redis
  let link = await getCachedLink(code);

  if (!link) {
    const row = await prisma.link.findUnique({ where: { code } });
    if (!row) {
      notFound();
      return;
    }
    if (row.expiresAt && row.expiresAt <= new Date()) {
      res.status(410).json({ error: "This short link has expired" });
      return;
    }
    link = { id: row.id, url: row.originalUrl };
    await cacheLink(code, link, row.expiresAt);
  }

  publishClick(link.id, req.get("referer") ?? "", req.get("user-agent") ?? "");
  res.redirect(302, link.url);
});
