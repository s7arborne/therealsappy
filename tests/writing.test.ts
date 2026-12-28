import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { groupBy } from "../src/lib/group";
import { projectHref, projectLinks } from "../src/lib/projects";
import { buildFeed } from "../src/lib/rss";
import { freeSlug, slugify } from "../src/lib/slug";
import { excerpt, imagesIn, readingMinutes, thoughtTitle } from "../src/lib/thoughts";

test("makes page addresses", () => {
  assert.equal(slugify("  Café & Sappy’s 2nd Post! "), "cafe-sappys-2nd-post");
  assert.equal(slugify("日本"), "");
  assert.ok(!slugify(`${"a".repeat(79)} b`).endsWith("-"));
  assert.equal(freeSlug("a", ["a", "a-2", null]), "a-3");
  assert.equal(freeSlug("a", ["a-b"]), "a");
});

test("reads text for titles, excerpts and reading time", () => {
  const publishedAt = new Date("2026-05-01");
  assert.equal(thoughtTitle({ title: "", publishedAt }), "1 May 2026");
  assert.equal(thoughtTitle({ title: "Hi", publishedAt }), "Hi");
  assert.equal(excerpt("# Title\n\n![x](https://a.test/b.png)\n\nFirst **bold** [link](https://a.test) & more.\n\nSecond"), "First bold link & more.");
  assert.equal(excerpt("one two three four", 9), "one two…");
  assert.equal(excerpt("# Only a heading"), "Only a heading");
  assert.equal(readingMinutes("word"), 1);
  assert.equal(readingMinutes("word ".repeat(1100)), 5);
});

test("finds uploaded images in text, and nothing else", () => {
  const mine = "https://abc.public.blob.vercel-storage.com/uploads/a-display-x.webp";
  assert.deepEqual(imagesIn(`![a](${mine}) ![b](https://other.test/b.png)`, `<img src="${mine}">`), [mine]);
});

test("treats # as no link and GitHub as code", () => {
  const p = { slug: null, url: "#", repoUrl: "" };
  assert.equal(projectHref(p), undefined);
  assert.equal(projectHref({ ...p, url: "javascript:alert(1)" }), undefined);
  assert.deepEqual(projectLinks({ url: "https://github.com/a/b", repoUrl: "" }), { live: "", repo: "https://github.com/a/b" });
  assert.deepEqual(projectLinks({ url: "https://a.test", repoUrl: "https://github.com/a/b" }), { live: "https://a.test", repo: "https://github.com/a/b" });
  assert.equal(projectHref({ ...p, slug: "x", url: "https://a.test" }), "/projects/x");
});

test("builds a valid feed", () => {
  const xml = buildFeed({ title: "A & B", description: "<d>", site: "https://s.test", items: [
    { title: "Q \u0001 <\"x\">", url: "https://s.test/thoughts/q", date: new Date("2026-05-01"), category: "", html: '<p><a href="/games">g</a> ]]> &amp;</p>' },
  ] });
  const doc = new JSDOM(xml, { contentType: "text/xml" }).window.document;
  assert.equal(doc.querySelector("item > title")!.textContent, 'Q  <"x">');
  assert.equal(doc.querySelector("item > description")!.textContent, '<p><a href="https://s.test/games">g</a> ]]> &amp;</p>');
  assert.equal(doc.querySelector("pubDate")!.textContent, "Fri, 01 May 2026 00:00:00 GMT");
});

test("groups in order of first appearance", () => {
  assert.deepEqual(groupBy(["b1", "a1", "b2"], s => s[0]), [["b", ["b1", "b2"]], ["a", ["a1"]]]);
});
