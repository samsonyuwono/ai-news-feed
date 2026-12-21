import { isAboutAi } from "./text.ts";
import type { NormalizedStory, Source } from "./types.ts";

export function isRelevant(source: Source, story: NormalizedStory): boolean {
  if (!source.filter_by_keywords) return true;
  return isAboutAi(`${story.title} ${story.excerpt ?? ""}`);
}
