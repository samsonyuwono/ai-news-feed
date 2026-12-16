# AI News Feed — Design

*2026-12-16 (supersedes the 2026-12-15 "Link Feed" design)*

## Intent

A deployed web app that aggregates AI news from real public sources into one deduplicated, topic-filtered feed. Users can vote on stories, save them to a reading list with notes, organize them into named collections, follow topics and search.

The user **codes it by hand** for two reasons:

1. **Manual coding practice.** React + TypeScript on the front end, and a real API, ingestion worker and database behind it.
2. **System design interview material.** In a frontend-leaning, full-stack interview ("design a news feed", "design Google News", "design a web crawler", "design autocomplete"), the user can speak from things they built and deployed.

It should be **realistic**: real data, real login, a public URL. It's built for practice, not to compete with existing products, so product positioning is out of scope.

## Goals

- Real stories ingested on a schedule from public sources, with no paywalled APIs.
- Full CRUD practice: an admin page to manage sources, **collections** (user-created named lists: create, rename, delete, add/remove stories), the reading list (save + note, edit note, remove), topic follows and votes.
- Deployed at a public URL from week 1, with real OAuth login.
- Each stage maps to a named concept and a likely interview question, and ends with a short **decision record**: the user's interview talking points.
- Hand-roll first, adopt the library second, where it teaches *why* the library exists (client cache).

## Non-goals

- Product differentiation or growth. It's a practice project that happens to be real.
- Horizontal scaling, Kubernetes, multi-region. These are discussed in decision records ("at scale" sections), not built.
- Visual polish. Plain CSS / CSS modules.
- Exhaustive tests. Tests are encouraged per stage, not a gate.

## Anti-goals (failure even if it works)

- Claude writes most of the app code. The user writes the core of each stage. AI help is fine for setup, config, deployment, OAuth wiring and tricky SQL, and as guidance on backend work. The README tags each step **[write]**, **[guided]** or **[help ok]**.
- The browser calling third-party sources directly. All external data goes through the ingestion worker.
- Finishing with an app but no decision records: nothing to say in an interview.

## Constraints

- **Frontend:** Vite + React + TypeScript, React Router, TanStack Query (from stage 4).
- **Backend:** Node + Express + TypeScript; a separate **ingestion worker** process in the same `server/` codebase.
- **Database:** Postgres via plain SQL with `pg` (no ORM: the user should see and tune queries). Managed Postgres on Neon: a `dev` branch for local work and the `production` branch for the live app.
- **Validation:** zod.
- **Hosting:** one Vercel project using Vercel Services (Beta): the Vite client and the Express API deploy together on one domain, and ingestion runs as a Vercel scheduled function. Postgres on Neon. (Decided 2026-12-16 over a static client on Vercel plus an API on Render or Railway; see the README's "Decisions so far".)
- **Auth:** GitHub OAuth with server-side sessions in an httpOnly cookie. *(Claude's call: GitHub is the easiest OAuth app to register, and cookie sessions are the interview-friendly default to contrast with JWTs.)*
- **Sources (all free, no key):**
  - Hacker News API, with stories filtered to AI by keyword.
  - arXiv API for new papers in cs.AI, cs.CL and cs.LG, capped per run.
  - RSS/Atom feeds from AI lab blogs and newsletters, where they publish one.
  - Respect each source's rate limits and terms. Send a descriptive User-Agent without personal details.
- **Repo layout:** `client/`, `server/` (API + worker), `docs/decisions/`.

## Approaches considered

| Option | Why not / why |
|---|---|
| Generic link-sharing feed (user posts) | Original plan. Rejected: not realistic, since nobody else would use it. |
| Award travel deals feed (seats.aero) | Realistic only with paid API access and terms that allow storing the data. Too uncertain. |
| Fantasy "Who do you take?" (Sleeper API) | Real data, but seasonal, and a niche audience. |
| **AI news aggregator** ✅ | Free, real, continuously updating sources; usable by anyone; maps to "design a news feed / Google News / web crawler". |

## Data model (starting point; refine and record why)

- `sources(id, name, kind ∈ {hn, arxiv, rss}, url, enabled, fetch_interval_min, last_fetched_at, etag, last_modified, last_status, last_error)`
- `stories(id, source_id, external_id, url, canonical_url UNIQUE, title, excerpt, author, published_at, first_seen_at, score)`
- `topics(id, slug, name, keywords text[])`, plus `story_topics(story_id, topic_id)`, assigned by keyword rules at ingestion.
- `users(id, github_id UNIQUE, username, avatar_url, is_admin, created_at)`
- `sessions(id, user_id, expires_at)`, or a session-store library's table.
- `votes(user_id, story_id, value, PRIMARY KEY(user_id, story_id))`
- `saves(user_id, story_id, note, created_at, updated_at, PRIMARY KEY(user_id, story_id))`: the reading list.
- `follows(user_id, topic_id, PRIMARY KEY(user_id, topic_id))`
- `collections(id, user_id, name, description, created_at, updated_at, UNIQUE(user_id, name))`
- `collection_items(collection_id, story_id, added_at, PRIMARY KEY(collection_id, story_id))`. Owner-only access.

Dedup v1 removes duplicates by **canonical URL**: lowercase host, strip `utm_*` and tracking params, strip trailing slash. Clustering the same story across different URLs is stretch.

## Ingestion design

- The worker runs as a Vercel scheduled function every 15 minutes and processes enabled sources whose interval has elapsed. There's no in-process scheduler, because Vercel functions aren't long-lived.
- Per source: fetch (use `ETag`/`If-Modified-Since` where supported) → parse → normalize → **idempotent upsert** on `canonical_url` → tag topics → update source status.
- Failures are recorded per source and don't stop other sources. Retries use exponential backoff + jitter.
- Per-run caps (e.g. arXiv max N results) protect the upstream APIs and the database.

## Stages (summary; the step-by-step lives in `README.md`)

**Phase 1: MVP (target ~2027-01-06).** The smallest version someone else would use: read fresh AI news by topic, sign in, keep a reading list.
0. Setup + **deploy a "hello" skeleton**
1. Ingestion worker + read API (offset pagination)
2. React feed, topic filter, sources admin CRUD (hand-rolled fetching)
3. Cursor pagination + infinite scroll
4. GitHub OAuth + sessions; client cache, hand-rolled then TanStack Query
5. Reading list (save, note, edit, remove) → **MVP launch**

**Phase 2 (target ~2027-01-15), in build order. If time runs short: 6 → 8 → 7 → 9 → 10.**
6. Votes with optimistic updates (the save button becomes optimistic too)
7. Follows + "For you" feed
8. Search + autocomplete
9. Collections: full CRUD on user-created lists, owner-only authorization
10. "Top today" ranking + interview prep

**Stretch:** cross-source story clustering, public shareable collections, comments, AI one-line summaries (cost and caching story), weekly email digest, an SSE "new stories" banner, rate limiting, performance pass.

## Timeline

Target: **MVP live by ~2027-01-06, Phase 2 by ~2027-01-15** (~4.5 weeks including the holidays). Ingestion, auth and deployment add scope compared with the original plan, so the README gives an explicit cut order.

## Backend experience

The user has a little backend experience and will use AI guidance there. Backend steps are **[guided]**: Claude explains the approach, the user types the code, Claude reviews. Setup, deployment and OAuth wiring are **[help ok]**. Frontend steps are **[write]**.

## System design study

About 1 hr/day alongside ~2.5 hrs of building. Each stage in the README has a **Study** box with topics, an "at scale" prompt to answer in the decision record, and a weekly practice question about a *different* system. Answers use the RADIO structure.

## How Claude helps

Per stage, on request: a brief with hints but no solution code, concept explanations, guidance on [guided] steps, a code review, and a mock interview question with feedback.

## Left to the builder

Component and file structure, styling, state shape of the hand-rolled cache, the exact SQL and indexes, which RSS feeds to start with, the topic keyword lists, the worker scheduling mechanism, and the hosting provider among equivalents.
