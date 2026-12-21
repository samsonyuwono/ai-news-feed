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

export function isAboutAi(text: string): boolean {
  return AI_PATTERN.test(text);
}

export function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function stripHtml(html: string): string {
  return collapseWhitespace(html.replace(/<[^>]+>/g, " "));
}

export function truncate(text: string, maximumLength: number): string {
  if (text.length <= maximumLength) return text;
  return `${text.slice(0, maximumLength).trimEnd()}…`;
}

export function parseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
