# 00. Stack and hosting

**Context:** Stage 0 needed a working skeleton deployed on day one: a React client, an Express API, a Postgres database, and a place for the scheduled ingestion job that arrives in Stage 1. Three things had to be decided: how the code talks to the database, where each piece runs, and how secrets are kept out of the repo.

**Options:**

*Database access*
- **An ORM (Prisma, Drizzle):** typed queries and generated migrations. But it hides the SQL, and the point of this project is to see and tune real queries (indexes, `EXPLAIN ANALYZE`, cursor pagination).
- **Raw SQL with `pg` (chosen):** every query is visible and tunable. Costs: more typing, no generated types, and I own the migration runner.

*Database hosting*
- **Postgres in Docker locally, a managed Postgres in production:** fast and offline for development, but Docker wasn't installed, and production needed a hosted database anyway.
- **Postgres installed on the Mac (Postgres.app):** fast, but one more thing to run, and still a separate production database.
- **Neon for both (chosen):** nothing to install, and branches give a separate `dev` copy of the database that can be reset from `production` when a migration goes wrong. Costs: network latency on every query, and the free tier's compute sleeps when idle, so the first query after a break is slow.

*App hosting*
- **Static client on Vercel + always-on API and worker on Render or Railway:** a real long-running Node process and an in-process scheduler. Costs: two hosts, cross-origin requests (a rewrite or CORS), harder cookies in Stage 4, and Render's free tier sleeps anyway.
- **Everything on Vercel with Vercel Services (chosen):** the Vite client and the Express API deploy together on one domain, and ingestion becomes a scheduled function. Costs: Services is in Beta, there's no long-lived process, and the Hobby plan limits the schedule (see below).

**Decision:**
- **Database access:** raw SQL with `pg`, plain `.sql` migrations in `server/db/migrations/`, run by a small script that records each file in `schema_migrations`, takes an advisory lock, and runs each file in a transaction. Applied migrations are never edited; changes go in a new numbered file.
- **Database:** Neon. A `dev` branch for local work (set in `neon.ts` to never expire) and the `production` branch for the live app. Migrations and seeds use the direct connection (`DATABASE_URL_UNPOOLED`); the app uses the pooled one (`DATABASE_URL`).
- **Hosting:** one Vercel project with two services in `vercel.json`. `client` serves the Vite build, with a fallback to `index.html` for client-side routes. `api` runs Express from `server/src/app.ts` and receives `/api/*`. `server/src/index.ts` only calls `listen()` for local development.
- **Ingestion (Stage 1):** a Vercel scheduled function every 15 minutes.
- **Secrets:** `.env` (local, pointing at Neon `dev`) is gitignored, as are `.neon` and `.vercel`. `.env.example` holds placeholders only. Production's connection string lives only in Neon and in Vercel's encrypted environment variables. One-off production commands pass it inline (`DATABASE_URL_UNPOOLED="$(neon connection-string production)" npm run db:migrate`), so it never lands in a file, the repo, or the terminal output.

**Why:**
- Raw SQL keeps the database work visible, which is the skill this project is practicing and the thing interviews ask about.
- Neon branches make migrations safe to try: run on `dev`, reset from `production` if wrong, then replay the same file on `production`. That's a staging database for free.
- One host and one domain removes a class of problems (CORS, cross-site cookies, mismatched client and API versions). Vercel Services deploys and rolls back the client and API together.
- Vercel's Hobby plan fits the ingestion job: a 15-minute schedule is allowed, each run can last up to 5 minutes, and failed runs aren't retried, which is acceptable because the next run comes 15 minutes later and the upsert on `canonical_url` makes repeated or overlapping runs harmless. Runs land anywhere in a 15-minute window, which is fine for news.
- Pooled connections for the app, because serverless functions open many short-lived connections; direct connections for migrations, because the advisory lock and session state don't survive Neon's transaction-mode pooler.

**At scale:** *1M daily active users, ~10 feed loads each; ~5k new stories a day.*

Traffic:
- 1M × 10 = 10M feed loads a day. 10M ÷ ~86,400 s ≈ **~120 requests/second on average**.
- Traffic isn't flat. Assume peaks of 3–5× the average: **~350–600 requests/second**.
- Reads dominate: the only writes are ingestion (5k stories/day ≈ 0.06/second) plus, later, votes and saves. This is a read-heavy system.

Storage:
- 5k stories/day × 365 ≈ **~1.8M stories a year**.
- A story row is roughly 1 KB (title ~100 B, two URLs ~200 B, excerpt ~500 B, the rest ~200 B). Indexes on `canonical_url`, `published_at` and the primary key roughly double it: **~2 KB per story → ~3.5–4 GB a year**. `story_topics` adds ~2 rows per story at a few dozen bytes each, so well under 1 GB.
- That's small for Postgres. Storage isn't the problem; read traffic is.

What breaks first, and what I'd change:
1. **Database reads.** 600 requests/second of identical "latest stories" queries would hammer one Postgres. The public feed is the same for everyone, so cache it: `Cache-Control` with a short `s-maxage` and `stale-while-revalidate` at the CDN, so most requests never reach the API. Then a Redis cache for hot pages, then read replicas.
2. **Connections.** Many serverless instances each opening connections would exhaust Postgres. The pooled `DATABASE_URL` (PgBouncer) already handles this; at scale, size the pool and keep queries short.
3. **Cold starts.** Neon's idle sleep and function cold starts add latency to the first request. Fine at this size; at scale, keep compute always on and rely on the CDN cache.
4. **Ingestion.** One 5-minute function can't crawl thousands of sources. Move to a queue with a worker pool, per-domain rate limits and a dead-letter queue (the Stage 1 at-scale prompt).
5. **Personalized pages** ("For you", saved flags) can't be shared at the CDN. They need per-user caching or precomputed feeds (Stage 7).

**Interview one-liner:** "I deployed on day one: a React client and an Express API as two services in one Vercel project, on one domain, with Postgres on Neon using raw SQL migrations. Neon branches give me a `dev` copy to test migrations before production, and secrets live only in `.env` locally and in Vercel and Neon in production. At 1M daily users it's about 120 requests a second average, 600 at peak, and only ~4 GB of stories a year, so it's read-heavy: the first thing I'd add is CDN caching for the public feed, then Redis and read replicas."
