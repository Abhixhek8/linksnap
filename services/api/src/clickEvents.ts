import { redis } from "./redis";

export const CLICK_STREAM = "clicks";

// Adds one click to the Redis Stream. Callers do not await this,
// so a slow or failing Redis does not delay the redirect.
export function publishClick(linkId: string, referrer: string, userAgent: string): void {
  redis
    .xAdd(
      CLICK_STREAM,
      "*", // let Redis generate the entry ID
      {
        linkId,
        clickedAt: new Date().toISOString(),
        referrer: referrer.slice(0, 512),
        userAgent: userAgent.slice(0, 512),
      },
      // Keep roughly the newest 100,000 entries so Redis memory stays bounded
      { TRIM: { strategy: "MAXLEN", strategyModifier: "~", threshold: 100_000 } },
    )
    .catch((err: Error) => console.error("Click event lost:", err.message));
}
