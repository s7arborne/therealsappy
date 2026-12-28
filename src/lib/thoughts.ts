import { formatDay } from "./dates";
import { htmlToText, renderMarkdown } from "./markdown";

export const THOUGHT_TYPES = [
  { key: "blog", label: "Blog" },
  { key: "journal", label: "Journal" },
] as const;

/** Journal entries may have no title, and go by their date instead. */
export function thoughtTitle(t: { title: string; publishedAt: Date | null }): string {
  return t.title || (t.publishedAt ? formatDay(t.publishedAt) : "Untitled");
}

/** Minutes to read, at about 220 words a minute. */
export function readingMinutes(md: string): number {
  const words = htmlToText(renderMarkdown(md)).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** The opening words as plain text, cut at a word. */
export function excerpt(md: string, max = 200): string {
  const text = htmlToText(renderMarkdown(md.trim().split(/\n\s*\n/).find(p => !/^(#|!\[|```)/.test(p)) ?? md));
  return text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/** Addresses of the pictures used in some Markdown, for cleaning up after edits. */
export function imagesIn(...texts: string[]): string[] {
  return [...new Set(texts.flatMap(t => t.match(/https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\/[^\s)"'<>\]]+/g) ?? []))];
}
