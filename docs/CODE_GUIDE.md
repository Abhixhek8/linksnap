# Code guide

Read in this order. Har phase ke baad "Verify" chalao, phir aage badho.
Set `TOKEN` for the curl commands after registering (Phase 2). All commands assume `docker compose up --build -d`.

## 1. Repo, Docker, database
- **Files:** `package.json`, `prisma/`, `docker-compose.yml`, the Dockerfiles.
- **Idea:** one repo, two services, one schema. A *container* is a small isolated machine for one program; *compose* starts them together. Inside compose, services find each other by name (`postgres`, `redis`), not `localhost`.
- **Linux bits:** `docker compose ps -a` (status), `docker compose logs -f api` (live logs).
- **Verify:** `curl http://localhost:8080/health`

## 2. Auth
- **Files:** `routes/auth.ts`, `middleware/auth.ts`, `app.ts`.
- **Express:** a *middleware* is a function `(req, res, next)` that runs before the route. It either responds or calls `next()`. Order matters.
- **helmet** sets safe headers. **CORS** lets the Vite dev server (another port) call the API. **zod** rejects bad input before it reaches the database.
- **Verify:**
```bash
curl -s localhost:8080/api/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"me@example.com","password":"password123"}'
TOKEN=paste_the_token_here
```

## 3. Links, redirect, cache
- **Files:** `routes/links.ts`, `routes/redirect.ts`, `shortCode.ts`, `linkCache.ts`.
- **Cache-aside:** pehle Redis check karo; nahi mila toh database se lao aur Redis mein daal do, with a TTL (time to live).
- **Ownership:** every query for a link also filters by `userId`, so you cannot touch another user's link.
- **Verify:**
```bash
curl -s localhost:8080/api/links -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"url":"https://example.com","alias":"demo"}'
curl -i localhost:8080/demo                 # 302
docker compose exec redis redis-cli ttl link:demo
```

## 4. Rate limit and click events
- **Files:** `middleware/rateLimit.ts`, `clickEvents.ts`.
- **Rate limit:** a counter per user that expires after 60 seconds.
- **Stream:** an append-only list in Redis. `XADD` adds an event. We do not `await` it.
- **Verify:** create 11 links within a minute (the 11th gets 429), then `docker compose exec redis redis-cli xlen clicks`.

## 5. Analytics service
- **Files:** `consumer.ts`, `processClick.ts`, `parse.ts`.
- **Consumer group:** Redis remembers which events this service has not acknowledged (`XACK`). After a crash it reads those again. That is why counting must be *idempotent* (same event twice, counted once).
- **Verify:** `docker compose stop analytics`, open `localhost:8080/demo` a few times, `docker compose start analytics`, then check the dashboard. The clicks appear.

## 6. Frontend
- **Files:** `frontend/src/`, `nginx.conf`.
- **Tailwind:** style with small classes. `p-4` is padding; `md:grid-cols-4` applies from medium screens up.
- **State:** plain `useState` and `useEffect`. No router or state library.
- **nginx:** serves the built React files and forwards everything else to the API, so both share one address.
- **Verify:** open http://localhost:8080 and narrow the window.

## 7. Tests
- **Files:** `services/*/tests/`, `jest.config.mjs`.
- **Jest** runs tests; **Supertest** calls the Express app without opening a port; `jest.mock` replaces the database and Redis with fakes.
- **Verify:** `npm ci && npm run db:generate && npm test`
- Try breaking the code (remove `removeCachedLink`, change the limit) and see which tests notice. Some changes are not covered.

## 8. CI/CD
- **Files:** `.github/workflows/`.
- `ci.yml`: install, migrate a throwaway database, check migrations match the schema, lint, test, build, then start the whole stack in Docker.
- `deploy.yml`: on `main`, run CI, push images to GitHub's registry, then SSH into EC2 and restart. It deploys only when `DEPLOY_ENABLED` is `true`. See [DEPLOY.md](DEPLOY.md).
- **Verify:** push to GitHub and open the Actions tab.
