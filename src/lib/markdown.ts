import { Marked, type Tokens } from "marked";
import DOMPurify from "dompurify";
import { JSDOM } from "jsdom";

const window = new JSDOM("").window;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const purify = DOMPurify(window as any);

/** A picture on a line of its own becomes a figure, with its title as the caption. */
const marked = new Marked({
  renderer: {
    image({ href, title, text }) {
      const caption = title && `<figcaption>${escapeHtml(title)}</figcaption>`;
      const img = `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}" loading="lazy">`;
      return caption ? `<figure>${img}${caption}</figure>` : img;
    },
    paragraph({ tokens }) {
      const alone = tokens.length === 1 && tokens[0].type === "image" ? (tokens[0] as Tokens.Image) : null;
      const html = this.parser.parseInline(tokens);
      return alone?.title ? `${html}\n` : `<p>${html}</p>\n`;
    },
  },
});

function escapeHtml(text: string) {
  return text.replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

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

/** Turns a review typed as plain text into the same simple HTML the feed has. */
export function textToReview(text: string): string {
  const escaped = text.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return escaped ? escaped.split(/\n+/).map(line => `<p>${line.trim()}</p>`).join("") : "";
}

/** The words of an HTML snippet, for short excerpts. */
export function htmlToText(html: string): string {
  const spaced = html.replace(/<(\/p|br\s*\/?|\/blockquote)>/gi, " $&");
  return (JSDOM.fragment(spaced).textContent ?? "").replace(/\s+/g, " ").trim();
}
