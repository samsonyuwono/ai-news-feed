import { fetchJson } from "../http.ts";
import type { Adapter } from "../types.ts";

const ITEM_LIMIT = 100;

export type HackernewsItem = {
  id: number;
  type?: "story" | "job" | "comment" | "poll" | "pollopt";
  by?: string;
  time?: number;
  title?: string;
  url?: string;
  text?: string;
  deleted?: boolean;
  dead?: boolean;
};

export const hackernewsAdapter: Adapter<HackernewsItem> = {
  fetch: async (source) => {
    const ids = await fetchJson<number[]>(`${source.url}/newstories.json`);
    const firstIds = ids.slice(0, ITEM_LIMIT);

    const items = await Promise.all(
      firstIds.map((id) =>
        fetchJson<HackernewsItem | null>(`${source.url}/item/${id}.json`),
      ),
    );

    return items.filter((item): item is HackernewsItem => item !== null);
  },
  normalize: (item) => {
    if (item.deleted || item.dead) return null;
    if (item.type !== "story") return null;
    if (!item.title || !item.url) return null;

    return {
      external_id: String(item.id),
      url: item.url,
      title: item.title,
      excerpt: item.text ?? null,
      author: item.by ?? null,
      published_at: item.time ? new Date(item.time * 1000) : null,
    };
  },
};
