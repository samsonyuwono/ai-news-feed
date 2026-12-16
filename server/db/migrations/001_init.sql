CREATE TABLE topics (
  id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug     text NOT NULL UNIQUE,
  name     text NOT NULL,
  keywords text[] NOT NULL DEFAULT '{}'
);

CREATE TABLE sources (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name               text NOT NULL,
  kind               text NOT NULL CHECK (kind IN ('hn', 'arxiv', 'rss')),
  url                text NOT NULL,
  enabled            boolean NOT NULL DEFAULT true,
  fetch_interval_min integer NOT NULL DEFAULT 15,
  last_fetched_at    timestamptz,
  etag               text,
  last_modified      text,
  last_status        integer,
  last_error         text
);

CREATE TABLE stories (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_id     bigint NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  external_id   text,
  url           text NOT NULL,
  canonical_url text NOT NULL UNIQUE,
  title         text NOT NULL,
  excerpt       text,
  author        text,
  published_at  timestamptz,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  score         integer NOT NULL DEFAULT 0
);

CREATE TABLE story_topics (
  story_id bigint NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  topic_id bigint NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  PRIMARY KEY (story_id, topic_id)
);
