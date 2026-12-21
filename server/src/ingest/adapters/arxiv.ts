import { fetchText } from "../http.ts";
import { collapseWhitespace } from "../text.ts";
import type { Adapter } from "../types.ts";
import { parseXml } from "../xml.ts";

const RESULT_LIMIT = 50;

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
    const parsed = parseXml(await fetchText(url));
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
