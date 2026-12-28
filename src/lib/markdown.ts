import { marked } from "marked";
import DOMPurify from "dompurify";
import { JSDOM } from "jsdom";

const window = new JSDOM("").window;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const purify = DOMPurify(window as any);

export function renderMarkdown(md: string): string {
  const raw = marked.parse(md, { async: false }) as string;
  return purify.sanitize(raw);
}

/** Keeps only simple text formatting from a review written elsewhere. */
export function sanitizeReview(html: string): string {
  return purify.sanitize(html, {
    ALLOWED_TAGS: ["p", "br", "b", "strong", "i", "em", "blockquote", "a"],
    ALLOWED_ATTR: ["href"],
    ALLOWED_URI_REGEXP: /^https?:\/\//i,
  }).trim();
}

/** The words of an HTML snippet, for short excerpts. */
export function htmlToText(html: string): string {
  const spaced = html.replace(/<(\/p|br\s*\/?|\/blockquote)>/gi, " $&");
  return (JSDOM.fragment(spaced).textContent ?? "").replace(/\s+/g, " ").trim();
}
