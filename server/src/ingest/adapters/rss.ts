import { fetchText } from "../http.ts";
import { parseDate, stripHtml, truncate } from "../text.ts";
import type { Adapter, NormalizedStory } from "../types.ts";
import { parseXml } from "../xml.ts";

const ITEM_LIMIT = 50;
const EXCERPT_LENGTH = 300;

type TextValue = string | { "#text": string };

export type RssItem = {
  title?: TextValue;
  link?: string[];
  guid?: TextValue;
  description?: TextValue;
  pubDate?: string;
  author?: string;
  "dc:creator"?: string;
};

export type AtomEntry = {
  id?: string;
  title?: TextValue;
  link?: { href: string; rel?: string }[];
  summary?: TextValue;
  published?: string;
  updated?: string;
  author?: { name: string }[];
};

export type FeedItem =
  { format: "rss"; item: RssItem } | { format: "atom"; entry: AtomEntry };

function textOf(value: TextValue | undefined): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === "string" ? value : value["#text"];
}

function excerptOf(html: string | undefined): string | null {
  if (!html) return null;
  return truncate(stripHtml(html), EXCERPT_LENGTH) || null;
}

function normalizeRssItem(item: RssItem): NormalizedStory | null {
  const title = textOf(item.title);
  const url = item.link?.[0];
  if (!title || !url) return null;

  return {
    external_id: textOf(item.guid) ?? url,
    url,
    title: stripHtml(title),
    excerpt: excerptOf(textOf(item.description)),
    author: item["dc:creator"] ?? item.author ?? null,
    published_at: parseDate(item.pubDate),
  };
}

function normalizeAtomEntry(entry: AtomEntry): NormalizedStory | null {
  const title = textOf(entry.title);
  const url = entry.link?.find(
    (link) => (link.rel ?? "alternate") === "alternate",
  )?.href;
  if (!title || !url) return null;

  return {
    external_id: entry.id ?? url,
    url,
    title: stripHtml(title),
    excerpt: excerptOf(textOf(entry.summary)),
    author: entry.author?.map((author) => author.name).join(", ") || null,
    published_at: parseDate(entry.published ?? entry.updated),
  };
}

export const rssAdapter: Adapter<FeedItem> = {
  fetch: async (source) => {
    const parsed = parseXml(await fetchText(source.url));

    if (parsed.rss) {
      const items: RssItem[] = parsed.rss.channel.item ?? [];
      return items
        .slice(0, ITEM_LIMIT)
        .map((item) => ({ format: "rss", item }));
    }

    const entries: AtomEntry[] = parsed.feed.entry ?? [];
    return entries
      .slice(0, ITEM_LIMIT)
      .map((entry) => ({ format: "atom", entry }));
  },
  normalize: (raw) =>
    raw.format === "rss"
      ? normalizeRssItem(raw.item)
      : normalizeAtomEntry(raw.entry),
};
