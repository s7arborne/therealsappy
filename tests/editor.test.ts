import assert from "node:assert/strict";
import { test } from "node:test";
import { MarkdownManager } from "@tiptap/markdown";
import { markdownKit, sameOnPage } from "../src/components/admin/editor/markdown-kit";
import { renderMarkdown } from "../src/lib/markdown";
import { autoSlug, isAutoSlug } from "../src/lib/slug";

const manager = new MarkdownManager({ extensions: markdownKit() });
const resave = (md: string) => manager.serialize(manager.parse(md));
const typed = (text: string) => manager.serialize({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });

test("opening and saving a post leaves the page as it was", () => {
  for (const md of [
    "## Heading\n\nSome **bold**, *italic*, ~~old~~ and `code` with a [link](https://a.b/c_d?e=1&f=2).",
    "- one\n- two\n  - deeper\n\n1. first\n2. second", "> quoted\n>\n> twice", "```ts\nif (a < b) {}\n\nreturn;\n```", "a\n\n---\n\nb",
    "one  \ntwo", "![Alt](https://a.b/c.webp \"A \\\"quoted\\\" caption\")", "| a | b |\n| --- | --- |\n| 1 | 2 |",
  ]) assert.ok(sameOnPage(resave(md), md), md);
});

test("typed characters stay as typed", () => {
  for (const text of ["# no heading", "- no list", "+ no list", "1. no list", "2) no list", "---", "2 * 3 * 4", "*a* _b_ `c`", "a <b> & c", "[x](y)", "#tag -5 1.5"]) {
    const html = renderMarkdown(typed(text)).trim();
    assert.equal(html.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"), `<p>${text}</p>`);
  }
});

test("formatting the editor can't hold is noticed", () => {
  for (const md of ["<b>bold</b> by hand", "- [ ] to do"]) assert.equal(sameOnPage(resave(md), md), false, md);
});

test("pictures: captions become figures, unfinished uploads are left out", () => {
  const image = (attrs: object) => manager.serialize({ type: "doc", content: [{ type: "image", attrs }] });
  assert.equal(image({ src: "", uploadId: "upload-1" }).trim(), "");
  assert.equal(image({ src: "https://a.b/c.webp", alt: "A [cat]", title: "" }), "![A  cat](https://a.b/c.webp)");
  assert.equal(renderMarkdown('![A cat](https://a.b/c.webp "My <cat>")').trim(),
    '<figure><img src="https://a.b/c.webp" alt="A cat" loading="lazy"><figcaption>My &lt;cat&gt;</figcaption></figure>');
  assert.match(renderMarkdown("![x](https://a.b/c.webp)"), /^<p><img /);
  assert.doesNotMatch(renderMarkdown('![x" onerror="alert(1)](https://a.b/c.webp "<script>alert(1)</script>")'), /<script|onerror="alert/);
});

test("a draft's address follows its title until it is set by hand", () => {
  assert.equal(autoSlug("Hello, World", "blog", "2026-12-28"), "hello-world");
  assert.equal(autoSlug("", "journal", "2026-12-28"), "journal-2026-12-28");
  assert.ok(isAutoSlug("hello-world-2", "Hello, World"));
  assert.ok(isAutoSlug("post-2026-12-28", ""));
  assert.ok(!isAutoSlug("my-own", "Hello, World"));
  assert.ok(!isAutoSlug("hello-world-again", "Hello, World"));
});
