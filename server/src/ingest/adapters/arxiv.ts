import { XMLParser } from "fast-xml-parser";
import type { Adapter } from "../types.ts";

const RESULT_LIMIT = 50;

const parser = new XMLParser({
  isArray: (name) => ["entry", "author"].includes(name),
});

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export type ArxivEntry = {
  id: string;
  title: string;
  summary: string;
  published: string;
  author: { name: string }[];
};

export const arxivAdapter: Adapter<ArxivEntry> = {
  fetch: async (source) => {
    const url = `${source.url}?search_query=cat:cs.AI+OR+cat:cs.CL+OR+cat:cs.LG&sortBy=submittedDate&sortOrder=descending&max_results=${RESULT_LIMIT}`;
    const response = await fetch(url);
    const xml = await response.text();
    const parsed = parser.parse(xml);
    return parsed.feed.entry ?? [];
  },
  normalize: (entry) => {
    const paperId = entry.id
      .replace("http://arxiv.org/abs/", "")
      .replace(/v\d+$/, "");

    return {
      external_id: paperId,
      url: `https://arxiv.org/abs/${paperId}`,
      title: collapseWhitespace(entry.title),
      excerpt: collapseWhitespace(entry.summary),
      author: entry.author.map((author) => author.name).join(", "),
      published_at: new Date(entry.published),
    };
  },
};
