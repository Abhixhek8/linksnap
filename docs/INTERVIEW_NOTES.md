# Interview notes

## 60-second pitch
"LinkSnap is a URL shortener with click analytics. It has a React dashboard and two Express services written in strict TypeScript. The API service handles login with JWT and bcrypt, link management and redirects. Redirects use a Redis cache-aside lookup, so most of them never touch PostgreSQL. Each click is pushed to a Redis Stream, and a separate analytics service consumes it and updates daily, referrer and device counters. Delivery is at-least-once, so I store processed event IDs to avoid double counting. In a local load test on a 2-vCPU machine, redirects did about 8,800 requests per second with the cache and 3,400 without. The main weakness I found is that the consumer handles only about 600 events per second, and batching its writes is the next step."

Say this only after you have read the code and run it yourself. If asked, be open that you built it with AI help and explain what you checked and changed.

## Questions and answers

**1. Why two services?** Redirects must be fast and always up; analytics can lag. If analytics stops, redirects continue and events wait in the stream.

**2. Is this really microservices?** Partly. They deploy and fail separately but share one database, so a schema change affects both. Strict microservices would give each its own data.

**3. How is a short code generated?** Seven characters from 62, each picked with `crypto.randomInt`. That is about 3.5 trillion options.

**4. What about collisions?** `code` has a unique index. A duplicate insert fails with Prisma error P2002 and we try a new code, up to 5 times. Checking first and then inserting would have a race.

**5. Why not hash the URL?** Same URL would give the same code across users, and truncated hashes still collide.

**6. Why 302 and not 301?** Browsers cache 301, so we would miss clicks, and edits or expiry would be ignored.

**7. Explain cache-aside.** The app checks Redis; on a miss it reads PostgreSQL and writes the result to Redis with a TTL. The cache holds only what has been asked for.

**8. How do you avoid stale cache?** Update and delete remove the key, and the TTL is a backstop. A read overlapping an update can still re-cache the old value until the TTL ends.

**9. How does expiry work with the cache?** The TTL is the smaller of 1 hour and the time left before expiry, rounded down.

**10. What if Redis goes down?** Redirects fall back to PostgreSQL, the rate limiter allows requests, click events are lost and logged, and `/health` returns 503.

**11. What is a cache stampede here?** When a popular key expires, many requests miss together and query the database. I do not handle this; a short lock or early refresh would.

**12. What about requests for codes that do not exist?** Impossible patterns are rejected immediately. Valid-looking unknown codes hit the database every time; caching "not found" briefly would help.

**13. How does the rate limiter work?** `INCR` a per-user key and set a 60-second expiry only if none exists (`NX`), inside `MULTI`. Above 10, return 429 with `Retry-After`.

**14. Its weakness?** A fixed window allows up to 20 requests around a boundary. A sliding window or token bucket fixes that.

**15. Why Redis Streams over pub/sub or a direct database write?** Pub/sub drops messages when nobody is listening. A direct write makes every redirect wait and ties it to analytics. Streams keep events and support acknowledgements.

**16. What delivery guarantee do you have?** Once an event is in the stream, at-least-once, as long as Redis keeps it. Getting it into the stream is best effort, and trimming can remove uncounted events under heavy load.

**17. How do you avoid double counting?** The stream entry ID is inserted into `ProcessedEvent` in the same transaction as the counter updates. Either all happen or none.

**18. What if the consumer crashes halfway?** The transaction rolls back and the event stays pending. On restart it reads ID `0`, meaning its own unacknowledged events, before new ones.

**19. Can you run two consumers?** They need different `CONSUMER_NAME` values, and events left by a dead consumer would need `XAUTOCLAIM`, which is not implemented.

**20. Which indexes and why?** Unique `Link.code` for redirects, `(userId, createdAt)` for the list, composite primary keys on counters for upserts.

**21. How are passwords stored?** bcrypt with cost 10. bcrypt salts each hash. I limit passwords to 72 bytes because bcrypt ignores the rest.

**22. How does JWT auth work, and its downside?** The server signs the user ID; each request is verified without a database lookup. A token cannot be revoked before it expires.

**23. Which security measures are there?** zod validation, only http/https URLs, helmet, a CORS allow-list, a body size limit, ownership checks, secrets in `.env`. Missing: HTTPS and login rate limiting.

**24. What do your tests cover and not cover?** Code generator, auth, redirect cache paths, rate limiter, parsers and click processing, all with mocks. They do not test real SQL or Redis behaviour, or the frontend. CI starts the full stack and checks health.

**25. How would you scale it?** Several API copies behind a load balancer, read replicas, a separate Redis for the stream, batched counter writes, and consumers sharing a group.
