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
  normalize: () => null,
};
