import { pool } from "../db.ts";
import type { NormalizedStory } from "./types.ts";

const UPSERT_STORY_SQL = `
  INSERT INTO stories (
    source_id, external_id, url, canonical_url,
    title, excerpt, author, published_at
  )
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  ON CONFLICT (canonical_url) DO UPDATE SET
    title        = EXCLUDED.title,
    excerpt      = COALESCE(EXCLUDED.excerpt, stories.excerpt),
    author       = COALESCE(EXCLUDED.author, stories.author),
    published_at = COALESCE(EXCLUDED.published_at, stories.published_at)
  RETURNING id
`;

export async function upsertStory(
  sourceId: string,
  story: NormalizedStory,
  canonicalUrl: string,
): Promise<string> {
  const result = await pool.query<{ id: string }>(UPSERT_STORY_SQL, [
    sourceId,
    story.external_id,
    story.url,
    canonicalUrl,
    story.title,
    story.excerpt,
    story.author,
    story.published_at,
  ]);
  return result.rows[0].id;
}
