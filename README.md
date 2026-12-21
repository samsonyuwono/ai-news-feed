# AI News Feed

A deployed app that pulls AI news from real public sources into one deduplicated feed you can filter by topic. Users sign in with GitHub, vote, save stories to a reading list with notes, organize them into collections, follow topics and search.

I'm building it by hand to practice React + full-stack coding **and** to have real things to talk about in frontend-leaning system design interviews ("design a news feed", "design Google News", "design a web crawler", "design autocomplete").

- Design: [`docs/specs/2026-12-16-ai-news-feed-design.md`](docs/specs/2026-12-16-ai-news-feed-design.md)
- Decision records (interview notes): `docs/decisions/`
- **Target: MVP live by ~Jan 6, 2027 · Phase 2 by ~Jan 15**

**Stack:** Vite + React + TS · React Router · TanStack Query · Node + Express + TS · ingestion worker · Postgres (`pg`, raw SQL) · zod · Vitest · GitHub OAuth · deployed on Vercel (client + API as Vercel Services, scheduled ingestion) + Neon Postgres

```
 HN API ─┐
 arXiv ──┼─> ingestion worker ──upsert──> Postgres <── Express API <── React app (browser)
 RSS ────┘   (scheduled)                                  │
                                                   GitHub OAuth (sessions)
```

---

## Decisions so far

Short log of what was decided and why. The full write-ups, with options and "at scale" answers, go in `docs/decisions/`.

| Decision | Why |
|---|---|
| **One repo** (`client/` + `server/`), no workspaces yet | Solo project; a feature changes the migration, API and UI together, so one branch and one commit. The code is still decoupled: the client only talks to the API over HTTP at `/api`. Revisit workspaces if shared types are needed. |
| **Neon** for Postgres, in development and production. No Docker | Production needed a hosted Postgres anyway, and there was nothing to install. Same SQL and `pg` driver as any Postgres. |
| **Neon branches:** `dev` for local work (set in `neon.ts` to never expire), `production` for the live app | Schema changes are tried on `dev` first; a bad migration is fixed by resetting `dev` from `production`. Other new branches expire after 7 days. |
| **Raw SQL migrations** in `server/db/migrations/`, run by a small script that records them in `schema_migrations` | See and tune the real SQL (no ORM). Applied files are never edited; changes go in a new numbered file. |
| Migrations and seeds use the **direct** connection (`DATABASE_URL_UNPOOLED`); the app uses the **pooled** one (`DATABASE_URL`) | The migration lock and session state don't work through Neon's connection pooler; app queries from many short-lived functions need it. |
| **Schema basics:** `bigint` identity ids, a `CHECK` constraint for `sources.kind`, `timestamptz`, `ON DELETE CASCADE` from sources and topics | Modern Postgres defaults; time zones stay correct; deleting a source or topic cleans up its stories and tags. |
| **Everything on Vercel** with **Vercel Services** (Beta): `client` serves the Vite build, `api` runs Express from `server/src/app.ts`, routed by `vercel.json` | One host and one domain: no CORS, simpler cookies in Stage 4, and the client and API deploy and roll back together. Chosen over a static client on Vercel plus an always-on API on Render or Railway. |
| **`app.ts` / `index.ts` split** in `server/src/` | `app.ts` exports the Express app for Vercel and for supertest; `index.ts` only calls `listen()` for local development. |
| **Ingestion runs as a Vercel scheduled function** every 15 minutes | Fits the Hobby plan: a 15-minute schedule is allowed, each run lands within a 15-minute window, a run can last up to 5 minutes, and failed runs aren't retried (the next run is the retry). The upsert on `canonical_url` makes repeated or overlapping runs harmless. |

## How to use this README

Steps are tagged:

- **[write]**: write it yourself. This is the practice. Ask for hints, not code.
- **[guided]**: backend steps. Ask Claude to explain the approach first, *you* type it, then ask for a review.
- **[help ok]**: fine to get AI help (setup, config, deployment, OAuth wiring, tricky SQL). Understand every line you keep.

At the end of every stage:

1. Write the decision record `docs/decisions/NN-topic.md` (template at the bottom). About 15 minutes.
2. Commit with a Conventional Commit, e.g. `feat(feed): add cursor pagination`, and **deploy**.
3. Optional: ask Claude for a code review and a mock interview question on the stage's concept.

## System design study (~1 hr/day)

Each stage has a **Study** box with:

- **Topics** that build on that week's code.
- An **at-scale prompt**: answer it in the decision record's "at scale" section.
- A weekly **practice question** about a *different* system, answered with **RADIO**: Requirements → Architecture → Data model → Interface (API) → Optimizations.

Daily rhythm: ~20 min reading, ~20 min answering out loud or sketching without notes. Keep a one-page `docs/cheatsheet.md` of numbers and rules of thumb.

**Resources:**
- **GreatFrontEnd, "Front End System Design"**: RADIO plus worked answers (news feed, autocomplete, chat). Partly free.
- **Hello Interview**: free backend write-ups. Start with "core concepts" and their news feed and web crawler breakdowns.
- **"System Design Primer"** (GitHub, donnemartin): a free reference to look things up in.
- **web.dev "Learn Performance"** and **MDN "HTTP caching"**.
- Optional: Alex Xu, *System Design Interview Vol. 1* (it has news feed, web crawler and autocomplete chapters).

---

## MVP

**The MVP is the smallest version someone else could actually use:** open a URL, read fresh AI news by topic, sign in, and keep a reading list.

**In the MVP (stages 0–5):**
- **Real ingestion:** HN + RSS (+ arXiv) on a schedule, with duplicates removed and topics tagged.
- **Feed:** latest stories, a topic filter, infinite scroll (cursor pagination).
- **Sources admin:** full CRUD, admin-only. *Your form-heavy CRUD practice.*
- **GitHub sign-in** (sessions).
- **Reading list:** save a story, add or edit a note, remove it. *User-owned CRUD.*
- **Client cache** with TanStack Query.
- **Deployed** at a public URL.

**Not in the MVP (Phase 2, stages 6–10):** votes, follows + "For you", collections, search/autocomplete, "Top today". Everything in the Stretch list comes after that.

**MVP done when:** a friend can open the link, browse today's AI news by topic, sign in with GitHub and save stories with notes. It runs for a few days with ingestion working unattended.

The MVP already gives you these interview stories: *web crawler / ingestion*, *pagination*, *auth*, *client caching*, *API design*. Phase 2 adds *optimistic updates*, *feed fan-out*, *autocomplete* and *ranking*.

---

## Schedule at a glance

About 4.5 weeks, including the holidays.

| Week | Dates | Stages | Practice question |
|---|---|---|---|
| 1 | Dec 16–21 | **MVP** · 0 Setup + deploy · 1 Ingestion + read API | Design a web crawler |
| 2 | Dec 22–28 | **MVP** · 2 React feed + sources admin CRUD | Design an image carousel |
| 3 | Dec 29–Jan 4 | **MVP** · 3 Cursor pagination · 4 Auth + client cache | Design Pinterest's image grid |
| 4a | Jan 5–6 | **MVP** · 5 Reading list → 🚀 **MVP launch** | — |
| 4b | Jan 7–11 | **Phase 2** · 6 Votes (optimistic) · 7 Follows + "For you" · 8 Autocomplete | Design a chat app (Messenger) |
| 5 | Jan 12–15 | **Phase 2** · 9 Collections · 10 "Top today" · mock interviews | Design Google News (full mock) |

**If the MVP slips, cut in this order:**
1. Use 2 sources instead of 3 (keep HN + RSS).
2. Skip the hand-rolled cache in stage 4 and go straight to TanStack Query. Still write the decision record on *why* it exists.

**Phase 2 priority if time runs short:** 6 Votes → 8 Autocomplete → 7 Follows → 9 Collections → 10 Top today. For anything you drop, study the concept and explain it in mock interviews instead.

---

# Phase 1: MVP

## Stage 0: Setup + deploy a skeleton (Week 1, ~1 day)

Deploying on day one means every later stage ships to a real URL.

- [x] **[write]** `git init`, `.gitignore`, folders `client/`, `server/`, `docs/decisions/`.
- [x] **[write]** `client/`: Vite (React + TS) rendering "AI News".
- [x] **[guided]** `server/`: Express + TS (`tsx` for dev) with `GET /api/health` → `{ ok: true }`.
- [x] **[help ok]** Neon Postgres (`dev` branch for local work, `production` for the live app), `.env` and `.env.example`.
- [x] **[guided]** `server/db/migrations/001_init.sql`: `sources`, `stories`, `topics`, `story_topics` (users, votes, saves and follows come later).
- [x] **[help ok]** A tiny migration runner script, plus a seed of 5–7 topics (LLMs, Agents, Research, Open-source models, Tools, Policy, Industry) with keyword lists.
- [x] **[write]** Vite dev proxy `/api` → Express; show the health response in the UI.
- [x] **[help ok]** Deploy: one Vercel project running the client and the API as Vercel Services (`vercel.json`), with the Neon `production` branch. Run migrations against production. Set env vars as secrets.

**Done when:** the public URL shows the health response from the production API.

**Decision record:** `00-stack-and-hosting.md`: raw SQL vs. ORM, where each piece is hosted and why, how secrets are handled.

> **Study:**
> - The **RADIO** answer structure. Use it for every practice question.
> - **Back-of-envelope estimation:** daily active users → requests per second → storage. Rough latency numbers.
> - **SQL vs. NoSQL**, and why relational data (users, stories, votes) starts in SQL.
> - **Deployment basics:** a CDN for static files vs. app servers, environment config, secrets.
>
> **At-scale prompt:** estimate requests per second for 1M daily active users (~10 feed loads each) and storage per year at ~5k new stories/day.

## Stage 1: Ingestion worker + read API (Week 1)

- [x] **[guided]** A source adapter interface: `fetch(source) → RawItem[]`, then `normalize(raw) → Story`.
- [x] **[guided]** HN adapter: pull top/new story ids, fetch the items, keep those whose title matches AI keywords.
- [ ] **[guided]** arXiv adapter: newest cs.AI / cs.CL / cs.LG papers, capped per run.
- [ ] **[guided]** RSS/Atom adapter (a parser library is **[help ok]**). Start with 3–5 feeds.
- [ ] **[write]** `canonicalizeUrl()`: lowercase host, strip `utm_*`/tracking params and the trailing slash. **[write]** Unit tests for it.
- [ ] **[guided]** Idempotent upsert on `canonical_url`. Running the worker twice must not create duplicates.
- [ ] **[write]** Topic tagging: match title/excerpt against each topic's keywords → `story_topics`.
- [ ] **[guided]** Per-source error handling: one failing source doesn't stop the others. Record `last_status` / `last_error`. Retry with backoff + jitter.
- [ ] **[guided]** Use `ETag` / `If-Modified-Since` where a source supports them.
- [ ] **[help ok]** Schedule it: a Vercel scheduled function every 15 min (no in-process scheduler: Vercel functions aren't long-lived).
- [ ] **[guided]** Read API: `GET /api/stories?topic=&limit&offset` (newest first) and `GET /api/topics`.
- [ ] **[guided]** A consistent error shape `{ error: { code, message } }`. **[guided]** One integration test for `GET /api/stories`.

**Done when:** production is ingesting real stories on a schedule, and `GET /api/stories` returns them with topics.

**Decision record:** `01-ingestion.md`: pull vs. push (polling vs. webhooks), idempotency, how duplicates are removed, failure isolation, being a polite client (rate limits, conditional requests).

> **Study:**
> - **Background jobs and queues:** cron vs. a job queue, workers, at-least-once delivery, why jobs must be idempotent.
> - **Retries:** exponential backoff + jitter; when *not* to retry.
> - **Polling vs. webhooks**, conditional HTTP requests (`ETag`).
> - **REST API design:** resources, status codes, safe/idempotent methods.
>
> **At-scale prompt:** you now ingest from 50,000 sources and some are slow or broken. Redesign the pipeline: a queue, a worker pool, per-domain politeness, a dead-letter queue.
>
> **Practice question (Week 1):** *Design a web crawler.* Your ingestion worker is a tiny crawler.

## Stage 2: React feed + sources admin (Week 2)

No data-fetching library yet. Feeling the pain is the point.

- [ ] **[write]** Routes: `/` (feed), `/topics/:slug`, `/admin/sources`.
- [ ] **[write]** `api.ts`: a thin `fetch` wrapper that parses JSON and throws a typed error on non-2xx responses.
- [ ] **[write]** Feed: story cards (title → original link, source, relative time, topic chips), with explicit **loading / error / empty** states and "Load more" (offset).
- [ ] **[write]** Topic filter: topic chips that navigate to `/topics/:slug`.
- [ ] **[guided]** API: `POST/PATCH/DELETE /api/sources` with zod validation. Admin-only later (open for now, local only).
- [ ] **[write]** Sources admin page, your **full CRUD form practice**: list sources with status and last error, add, edit (name, URL, interval, enabled) and delete with a confirm step. Show server validation errors per field.
- [ ] Notice and **write down** the pain: refetching everywhere, stale lists after an edit.

**Done when:** the deployed feed shows real stories, filters by topic, and sources can be managed from the UI.

**Decision record:** `02-component-architecture.md`: page vs. presentational components, where state lives (local / URL / server), the pain list.

> **Study:**
> - **Rendering:** CSR vs. SSR vs. SSG vs. ISR, hydration. Why real news sites often use SSR (SEO, first paint), and what that would mean for this app.
> - **State categories:** local UI, shared app, server cache, URL state.
> - **Component architecture:** containers vs. presentational components, colocation, composition.
>
> **At-scale prompt:** should the public feed be server-rendered and cached at a CDN? Which pages could be, and which can't (personalized ones)?
>
> **Practice question (Week 2):** *Design an image carousel.*

## Stage 3: Cursor pagination + infinite scroll (Week 3, first half)

- [ ] **[guided]** `GET /api/stories?cursor&limit`, with a cursor on `(published_at, id)`, returning `{ items, nextCursor }`.
- [ ] **[help ok]** Composite index. **[guided]** `EXPLAIN ANALYZE` before and after; ask Claude to walk you through the output.
- [ ] **[write]** An `IntersectionObserver` sentinel loads the next page.
- [ ] **[write]** Edge case: run the worker mid-scroll so new stories arrive. Confirm there are no duplicates or gaps. Compare with offset pagination.

**Done when:** smooth infinite scroll on production with no duplicates while ingestion runs.

**Decision record:** `03-pagination.md`: offset vs. cursor, the index, and how you'd page a *ranked* feed later (stage 10).

> **Study:**
> - **Indexes:** B-trees, composite index column order, the write cost of indexes.
> - **Replication:** read replicas, replication lag, read-your-own-writes.
> - **Sharding:** choosing a shard key (by time? by source?), hot spots.
>
> **At-scale prompt:** `stories` has 1B rows. Would you shard, partition by time, or archive? How does your cursor query change?

## Stage 4: Auth + client cache (Week 3, second half)

- [ ] **[help ok]** Register a GitHub OAuth app (dev + prod callback URLs).
- [ ] **[guided]** OAuth flow: `/api/auth/github` → callback → upsert user → create a session → httpOnly, `Secure`, `SameSite=Lax` cookie. `/api/auth/me` and `/api/auth/logout`.
- [ ] **[guided]** `requireUser` and `requireAdmin` middleware. Lock down the sources CRUD to admins only (set yourself as admin).
- [ ] **[write]** Client: sign-in button, the current user in the header, a protected admin route.
- [ ] **[write]** *(Timebox ~3 hrs.)* A hand-rolled normalized cache: `Map<storyId, Story>` plus feed pages holding ids, with stale-while-revalidate.
- [ ] **[write]** Replace it with TanStack Query: `useInfiniteQuery` (feed), `useQuery` (me, topics, sources), `useMutation` + invalidation for the sources CRUD.

**Done when:** you can sign in with GitHub on production, only you can manage sources, and the stage 2 pain is gone.

**Decision records:** `04a-auth.md` (sessions vs. JWT, cookie flags, CSRF, why OAuth) and `04b-client-cache.md` (normalized vs. query-keyed caches, invalidation, what TanStack Query gave you).

> **Study:**
> - **Auth:** the OAuth 2.0 authorization code flow, sessions vs. JWTs, cookie flags, CSRF, CORS.
> - **Client caches:** normalized (Apollo/Relay) vs. query-keyed (TanStack Query/SWR).
> - **HTTP caching + CDNs:** `Cache-Control`, `ETag`/`304`, `stale-while-revalidate`.
> - **Server caches:** cache-aside vs. write-through, TTLs, invalidation, thundering herd, Redis.
>
> **At-scale prompt:** where would Redis sit? What about sessions across 10 API servers? Which feed responses can be cached, and for how long?
>
> **Practice question (Week 3):** *Design Pinterest's image grid* (infinite scroll, masonry layout, image loading).

## Stage 5: Reading list (Jan 5–6, ~4–6 hrs) · MVP launch

- [ ] **[guided]** Migration: `saves(user_id, story_id, note, created_at, updated_at, PRIMARY KEY(user_id, story_id))`.
- [ ] **[guided]** API: `GET /api/saves`, `PUT /api/saves/:storyId { note? }` (idempotent save), `PATCH /api/saves/:storyId` (edit note), `DELETE /api/saves/:storyId`. Signed-in users only; each user sees only their own saves.
- [ ] **[guided]** Include `saved: boolean` on stories in the feed for the signed-in user (a join; watch the query plan).
- [ ] **[write]** A save/unsave button on story cards (invalidate on success for now; it becomes optimistic in stage 6).
- [ ] **[write]** A `/saved` page: the list, inline note editing (edit → save / cancel), remove with undo or confirm.
- [ ] **[write]** Signed-out behavior: clicking save prompts sign-in.
- [ ] 🚀 **Launch check:** ingestion has run unattended for 24h+, no errors in logs, someone else has tried it.

**Done when:** the MVP checklist at the top passes on production.

**Decision record:** `05-reading-list.md`: resource design for per-user data, authorization (checking ownership at the data layer), the `saved` flag join.

> **Study:**
> - **Authorization:** authentication vs. authorization, ownership checks at the data layer, IDOR bugs (changing an id in the URL exposes someone else's data).
> - **Observability basics:** logs, metrics, alerts. How would you know ingestion stopped at 3am?
>
> **At-scale prompt:** at 10M users, the feed query joins `saves` for every story card. Keep the join, batch-fetch the saved ids, or cache each user's saved set in Redis?

---

# Phase 2

## Stage 6: Votes with optimistic updates (Jan 7–8)

- [ ] **[guided]** Migration: `votes(user_id, story_id, value, PRIMARY KEY(user_id, story_id))`, plus `stories.score`.
- [ ] **[guided]** `PUT /api/stories/:id/vote { value: -1|0|1 }`: idempotent upsert and a `score` delta **in one transaction**.
- [ ] **[guided]** A dev-only failure flag (e.g. `FAIL_WRITES=0.3`) to test rollbacks.
- [ ] **[write]** Optimistic vote: `onMutate` / rollback in `onError` / reconcile in `onSettled`. Handle rapid double-clicks.
- [ ] **[write]** Make the stage 5 save button optimistic too. It updates the feed cache *and* the `/saved` list.
- [ ] **[guided]** A test: voting twice with the same value doesn't change the score twice.

**Done when:** spam-clicking with failures on leaves the UI and the DB in agreement.

**Decision record:** `06-optimistic-votes.md`: optimistic UI and rollback, idempotency, denormalized `score` vs. `COUNT(*)`.

> **Study:**
> - **Consistency:** strong vs. eventual. Which parts of the app can be eventually consistent.
> - **Idempotency keys** and retries for writes.
> - **Counting at scale:** hot rows, sharded counters, batching through a queue.
>
> **At-scale prompt:** a story goes viral with 50k votes a minute. Your score row is a hot spot. Redesign it.

## Stage 7: Follows + "For you" (Jan 9)

- [ ] **[guided]** `follows(user_id, topic_id, PRIMARY KEY(user_id, topic_id))`; `PUT/DELETE /api/follows/:topicId`, `GET /api/follows`.
- [ ] **[write]** Follow buttons on topics (optimistic).
- [ ] **[guided]** `GET /api/feed/for-you?cursor`: stories from followed topics, computed when requested.
- [ ] **[write]** A "Latest" / "For you" tab switch; an empty state that nudges users to follow topics.

**Decision record:** `07-for-you.md`: computed when requested vs. precomputed when stories arrive; what you'd do at scale.

> **Study:** **fan-out on write vs. fan-out on read**, and the hybrid for huge topics or celebrity accounts. *The core of "design a news feed".*
>
> **At-scale prompt:** 10M users each follow ~5 topics, and 5k stories/day arrive. Precompute per user or query when requested? Where does the per-user feed live?

## Stage 8: Search + autocomplete (Jan 10–11)

- [ ] **[help ok]** `pg_trgm` or Postgres full-text search, plus the index.
- [ ] **[guided]** `GET /api/search?q=&limit=8` returning stories and topics.
- [ ] **[write]** A search box with a hand-written `useDebounce`.
- [ ] **[write]** Cancel stale requests (`AbortController`) and ignore out-of-order responses.
- [ ] **[write]** Keyboard navigation (↑ ↓ Enter Esc) and ARIA combobox roles.
- [ ] **[write]** Throttle the network in DevTools: fast typing never shows stale results.

**Decision record:** `08-autocomplete.md`: debounce vs. throttle, race conditions, cancellation, the index choice, accessibility.

> **Study:**
> - **Search systems:** inverted indexes, why Elasticsearch exists, top-k-per-prefix tries, caching popular prefixes.
> - **Real-time delivery:** polling vs. long polling vs. SSE vs. WebSockets.
> - **Rate limiting:** token bucket vs. sliding window.
>
> **At-scale prompt:** 100M searches/day. What do you precompute, where is it cached, and how fresh must it be?
>
> **Practice question (Week 4):** *Design a chat app like Messenger.*

## Stage 9: Collections (Jan 12–13, ~4–6 hrs)

Named lists of stories ("Agents reading", "Papers to try"). Full CRUD on content users create themselves.

- [ ] **[guided]** Migration: `collections(id, user_id, name, description, created_at, updated_at, UNIQUE(user_id, name))` and `collection_items(collection_id, story_id, added_at, PRIMARY KEY(collection_id, story_id))`.
- [ ] **[guided]** API: `GET/POST /api/collections`, `GET/PATCH/DELETE /api/collections/:id`, `PUT/DELETE /api/collections/:id/stories/:storyId`. Owner-only (404 vs. 403: decide and record why). A duplicate name returns 409.
- [ ] **[write]** `/collections` page: list with story counts, a create form, inline rename/edit description, and delete with a confirm step.
- [ ] **[write]** `/collections/:id` page: its stories, with remove.
- [ ] **[write]** An "Add to collection" menu on story cards (optimistic checkboxes, plus "+ New collection" inline).
- [ ] **[write]** Cache updates: adding a story updates the count and the detail page without a full refetch.
- [ ] **[guided]** Tests: owner-only access, duplicate name → 409, adding the same story twice is a no-op.

**Decision record:** `09-collections.md`: the many-to-many model, delete cascade behavior, cache update strategy.

> **Study:** many-to-many modeling; REST design for nested resources.
>
> **At-scale prompt:** you add **shareable public collections**. How do you generate the URL (ids vs. slugs vs. random tokens), cache public pages at a CDN, and invalidate when the owner edits one?

## Stage 10: "Top today" + interview prep (Jan 14–15)

- [ ] **[guided]** A "Top today" tab: rank stories from the last 24h by a hot score (votes, with decay by age). Cursor on `(hot_score, id)`, or snapshot it periodically. Record why.
- [ ] `docs/architecture.md`: a diagram of sources → worker → DB → API → client, auth, and where caching would go.
- [ ] Re-read every decision record and tighten each "Interview one-liner".
- [ ] **Study:** consistency vs. availability (CAP), web security (XSS, CSRF, CSP), an accessibility review.
- [ ] 2–3 mock interviews with Claude: **"Design Google News"** and **"Design a news feed"**, using this project as your reference.

**Decision record:** `10-ranking.md`: paging a ranked, changing list; snapshot vs. live scores.

---

## Stretch (after Jan 15)

- **Story clustering:** group the same story across sources (title similarity, shared links). Shows "5 sources".
- **AI one-line summaries** at ingestion, using a small, cheap model. Cache them per story, budget the cost, and handle failures. A great "cost + caching" interview story.
- **SSE "N new stories" banner.**
- **Public shareable collections** (unguessable link, CDN-cached page).
- **Weekly email digest** of top stories in your followed topics (a scheduled job + email provider).
- **Rate limiting** on write endpoints (token bucket).
- **Comments** on stories (threaded: adjacency list + recursive CTE).
- **Performance pass:** measure with Profiler/Lighthouse, virtualize the feed, code-split routes, then re-measure.

---

## Decision record template

`docs/decisions/NN-topic.md`

```md
# NN. <Decision>

**Context:** what problem showed up
**Options:** 2–3 approaches, with pros and cons of each
**Decision:** what I chose
**Why:** the deciding reasons
**At scale:** what breaks first, and what I'd change (answer the stage's at-scale prompt here)
**Interview one-liner:** how I'd say this in 30 seconds
```
