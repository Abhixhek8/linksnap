import { config } from "./config";
import { redis } from "./redis";

export interface CachedLink {
  id: string;
  url: string;
}

const key = (code: string) => `link:${code}`;

// Every function here swallows Redis errors: the cache is only a speed-up,
// so redirects must keep working from the database when Redis is down.

export async function getCachedLink(code: string): Promise<CachedLink | null> {
  try {
    const value = await redis.get(key(code));
    return value ? (JSON.parse(value) as CachedLink) : null;
  } catch (err) {
    console.error("Cache read failed:", (err as Error).message);
    return null;
  }
}

export async function cacheLink(code: string, link: CachedLink, expiresAt: Date | null) {
  let ttl = config.CACHE_TTL_SECONDS;
  if (expiresAt) {
    // Never keep an entry longer than the link itself lives
    ttl = Math.min(ttl, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  }
  if (ttl < 1) return;

  try {
    await redis.set(key(code), JSON.stringify(link), { expiration: { type: "EX", value: ttl } });
  } catch (err) {
    console.error("Cache write failed:", (err as Error).message);
  }
}

export async function removeCachedLink(code: string) {
  try {
    await redis.del(key(code));
  } catch (err) {
    console.error("Cache delete failed:", (err as Error).message);
  }
}
