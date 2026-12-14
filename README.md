<<<<<<< HEAD
# LinkSnap

A URL shortener with click analytics: React dashboard, two Express services, PostgreSQL and Redis.

![Home page](docs/dashboard.png)

## Features

- Register and log in (bcrypt password hashes, JWT valid for 1 day)
- Short links with a random 7-character base62 code, optional custom alias and expiry date
- `302` redirect with a Redis cache; unknown codes return 404 and expired ones 410
- Per-link analytics: total clicks, clicks per day (30 days, UTC), top 5 referrers, browser and device
- Rate limit on link creation: 10 per minute per user
- Editing a link's URL or expiry is available in the API, not yet in the dashboard

## Architecture

```mermaid
flowchart LR
  B[Browser] --> N[nginx: React app and proxy]
  N -->|"/api, /:code"| A[api-service]
  A -->|users, links| P[(PostgreSQL)]
  A -->|cache, rate limit| R[(Redis)]
  A -->|XADD click| S[[Redis Stream: clicks]]
  S -->|XREADGROUP| W[analytics-service]
  W -->|counters| P
  A -->|read stats| P
```

The stream lives inside the same Redis server. Both services share one database.

## Run with Docker

```bash
cp .env.example .env    # then set JWT_SECRET and POSTGRES_PASSWORD
docker compose up --build -d
```

Open http://localhost:8080. The API health check is at http://localhost:8080/health.

## Run without Docker

Needs Node 22, PostgreSQL and Redis 7. In `.env` set `DATABASE_URL`, `REDIS_URL` and `PUBLIC_URL=http://localhost:4000`.

```bash
npm ci && npm run db:generate && npm run db:deploy && npm run build
npm run start:api                          # terminal 1
npm run start:analytics                    # terminal 2
cd frontend && npm ci && npm run dev       # terminal 3, http://localhost:5173
```

## Tests and lint

```bash
npm run db:generate
npm test        # 36 tests; database and Redis are mocked
npm run lint
```

## API

| Method and path | Auth | Body | Responses |
|---|---|---|---|
| `POST /api/auth/register` | no | `email`, `password` (8+) | 201, 400, 409 |
| `POST /api/auth/login` | no | `email`, `password` | 200, 400, 401 |
| `GET /api/links` | yes | | 200 (newest 100), 401 |
| `POST /api/links` | yes | `url`, `alias?`, `expiresAt?` | 201, 400, 401, 409, 429 |
| `PATCH /api/links/:id` | yes | `url?`, `expiresAt?` (null removes it) | 200, 400, 401, 404 |
| `DELETE /api/links/:id` | yes | | 204, 401, 404 |
| `GET /api/links/:id/stats` | yes | | 200, 401, 404 |
| `GET /:code` | no | | 302, 404, 410 |
| `GET /health` | no | | 200, 503 |

Auth header: `Authorization: Bearer <token>`.

## Load test

`autocannon -c 50 -d 10` against one link, directly on the API port (not through nginx). Three runs each, median shown. API, PostgreSQL, Redis and autocannon all ran on one 2-vCPU Linux machine (Xeon 2.10 GHz), Node 22, without Docker. The analytics service was stopped during these runs.

| Redirect path | Requests/s | p50 | p99 | Errors |
|---|---|---|---|---|
| With Redis cache | 8,814 | 4 ms | 14 ms | 0 |
| Cache switched off (temporary patch) | 3,375 | 13 ms | 36 ms | 0 |

Every response was a 302. **The analytics consumer is much slower than the redirect path:** it processed about 600 events/s in a separate run. These numbers come from one small machine and will differ elsewhere.

## Design decisions and trade-offs

**Random base62, not hashing.** Hashing the URL gives the same code for the same URL, so two users would share one link and its analytics, and a shortened hash can still collide. A counter in base62 never collides but lets anyone guess other links. Random codes are hard to guess; the unique index catches the rare collision and we retry (up to 5 times).

**302, not 301.** Browsers cache a 301, so later clicks would skip our server: no analytics, and editing or expiry would not take effect. The cost of 302 is that every click reaches us.

**Cache-aside.** Read Redis first; on a miss read PostgreSQL and store the result with a TTL (1 hour, or less if the link expires sooner). Update and delete remove the key. Redirects keep working if Redis is down. A read that overlaps an update can re-cache the old URL until the TTL ends.

**Redis Streams for clicks.** The redirect does not wait for analytics. Unlike pub/sub, a stream keeps events while the consumer is down, and a consumer group tracks what was acknowledged. Delivery is at-least-once, so `ProcessedEvent` stops double counting. Kafka would be far more to run for this size.

**Counters, not one row per click.** Stats queries stay small. The cost: raw click history is gone, so new kinds of report cannot be built from old data.

**Indexes.** Unique `Link.code` (redirect lookup), `Link(userId, createdAt)` (list my links), composite primary keys on the counter tables (upsert and read by link).

**Fail-open rate limit.** A fixed window (`INCR` + `EXPIRE`) is easy to explain. It allows a burst of up to twice the limit at a window edge, and it is skipped when Redis is down.

**Scaling for read-heavy traffic.** Redirects are the hot path. The API keeps no session state, so run several copies behind a load balancer; add PostgreSQL read replicas for cache misses; move Redis to a managed instance with a replica; put the stream on its own Redis; batch counter updates in the consumer.

## Known limitations

- Under sustained load above what the consumer can process, the stream (capped at about 100,000 entries) drops the oldest events, including uncounted ones.
- Clicks are lost while Redis is down.
- HTTP only: no TLS.
- Login and register are not rate limited.
- A JWT cannot be revoked before it expires; the token is kept in `localStorage`, which a script injection could read.
- Destination URLs are not checked for phishing or malware.

## Future work

Edit button in the dashboard, pagination, login rate limit, HTTPS, batched stat writes, cleanup of `ProcessedEvent`, `XAUTOCLAIM` for multiple consumers, caching of unknown codes, integration and frontend tests.

## More docs

[Code guide](docs/CODE_GUIDE.md) · [Deploy to EC2](docs/DEPLOY.md) · [Sprint plan](docs/AGILE.md) · [Interview notes](docs/INTERVIEW_NOTES.md)
=======
# linksnap
>>>>>>> b9bb1888ee77f7bd933fb906015616d4a19585e8
