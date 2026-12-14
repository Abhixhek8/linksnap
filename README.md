# LinkSnap

A URL shortener with click analytics. Work in progress: see Status.

## Status

Done: monorepo setup, database schema and migration, two Express services with a `/health` endpoint, Docker files.

Future work: auth, link CRUD and redirect, caching, rate limiting, click events, analytics processing, frontend, tests, CI/CD.

## Run with Docker

```bash
cp .env.example .env
docker compose up --build
curl http://localhost:4000/health
curl http://localhost:4001/health
```

## Run without Docker

Needs Node 22 and a running PostgreSQL and Redis that match the URLs in `.env`.

```bash
cp .env.example .env
npm ci
npm run db:generate
npm run db:deploy
npm run build
npm run start:api         # terminal 1
npm run start:analytics   # terminal 2
```
