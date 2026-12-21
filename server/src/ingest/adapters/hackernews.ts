import type { Adapter } from "../types.ts";

const ITEM_LIMIT = 100;

const AI_KEYWORDS = [
  "ai",
  "artificial intelligence",
  "llm",
  "llms",
  "gpt",
  "claude",
  "gemini",
  "openai",
  "anthropic",
  "machine learning",
  "neural network",
  "transformer",
  "agent",
  "agents",
];

const AI_PATTERN = new RegExp(`\\b(${AI_KEYWORDS.join("|")})\\b`, "i");

function isAboutAi(title: string): boolean {
  return AI_PATTERN.test(title);
}

export type HackernewsItem = {
  id: number;
  type?: "story" | "job" | "comment" | "poll" | "pollopt";
  by?: string;
  time?: number;
  title?: string;
  url?: string;
  text?: string;
  score?: number;
  deleted?: boolean;
  dead?: boolean;
};

export const hackernewsAdapter: Adapter<HackernewsItem> = {
  fetch: async (source) => {
    const response = await fetch(`${source.url}/newstories.json`);
    const ids: number[] = await response.json();
    const firstIds = ids.slice(0, ITEM_LIMIT);

    const items: (HackernewsItem | null)[] = await Promise.all(
      firstIds.map(async (id) => {
        const itemResponse = await fetch(`${source.url}/item/${id}.json`);
        return itemResponse.json();
      }),
    );

    return items.filter((item): item is HackernewsItem => item !== null);
  },
  normalize: (item) => {
    if (item.deleted || item.dead) return null;
    if (item.type !== "story") return null;
    if (!item.title || !item.url) return null;
    if (!isAboutAi(item.title)) return null;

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
