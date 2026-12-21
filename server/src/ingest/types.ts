export type Source = {
  id: string;
  kind: "hn" | "arxiv" | "rss";
  url: string;
  etag: string | null;
  last_modified: string | null;
  filter_by_keywords: boolean;
};

export type NormalizedStory = {
  external_id: string | null;
  url: string;
  title: string;
  excerpt: string | null;
  author: string | null;
  published_at: Date | null;
};

export type Adapter<Raw> = {
  fetch: (source: Source) => Promise<Raw[]>;
  normalize: (raw: Raw) => NormalizedStory | null;
};
