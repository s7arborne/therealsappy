import type { Extensions } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { Paragraph } from "@tiptap/extension-paragraph";
import { TableKit } from "@tiptap/extension-table";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { marked } from "marked";

/** Text that only looks like Markdown at the start of a line has to stay text. */
const escapeLineStarts = (md: string) =>
  md.replace(/^(\s*)(#{1,6}(?=\s|$)|[-+](?=\s|$)|-{3,}\s*$|={2,}\s*$)/gm, "$1\\$2").replace(/^(\s*\d{1,9})([.)])(?=\s|$)/gm, "$1\\$2");

const Text = Paragraph.extend({
  // Blank lines are only for spacing while writing, so they aren't stored.
  renderMarkdown: (node, helpers) => escapeLineStarts(helpers.renderChildren(node.content ?? [])),
});

export const PostImage = Image.extend({
  addAttributes() {
    return { ...this.parent?.(), uploadId: { default: null, rendered: false } };
  },
  // Pictures still uploading have no address yet, so they are left out.
  renderMarkdown: node => {
    const { src, alt, title } = node.attrs ?? {};
    if (!src) return "";
    const caption = String(title ?? "").replace(/\s+/g, " ").trim().replace(/["\\]/g, "\\$&");
    return `![${String(alt ?? "").replace(/[[\]\\\n]/g, " ").trim()}](${src}${caption && ` "${caption}"`})`;
  },
});

/** What the editor can hold. Everything is stored as Markdown. */
export const markdownKit = (image = PostImage): Extensions => [
  StarterKit.configure({ paragraph: false, underline: false, heading: { levels: [1, 2, 3, 4] }, link: { openOnClick: false, defaultProtocol: "https" } }),
  Text, image, TableKit, Markdown,
];

/** Whether two pieces of Markdown come out the same on the page. */
export const sameOnPage = (a: string, b: string) => {
  const html = (md: string) => (marked.parse(md, { async: false }) as string).replace(/\s+/g, " ").trim();
  return html(a) === html(b);
};
