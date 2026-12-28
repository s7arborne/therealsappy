import assert from "node:assert/strict";
import { test } from "node:test";
import { arrangeSections, HOME_SECTIONS } from "../src/lib/home";
import { listMeta, pageMeta } from "../src/lib/seo";

test("homepage keeps the default order until one is saved", () => {
  assert.deepEqual(arrangeSections([]).map(s => s.key), HOME_SECTIONS.map(s => s.key));
  assert.ok(arrangeSections([]).every(s => s.visible));
});

test("homepage follows the saved order, puts new sections last and ignores unknown ones", () => {
  const got = arrangeSections([{ key: "food", visible: false, order: 0 }, { key: "music", visible: true, order: 1 }, { key: "old", visible: true, order: 2 }]);
  assert.deepEqual(got.map(s => s.key), ["food", "music", ...HOME_SECTIONS.map(s => s.key).filter(k => k !== "food" && k !== "music")]);
  assert.equal(got[0].visible, false);
});

test("page metadata is complete on every page", () => {
  const list = listMeta("food");
  assert.equal(list.alternates?.canonical, "/food");
  assert.deepEqual(list.openGraph?.images, [{ url: "/og/food", width: 1200, height: 630, alt: "Food" }]);
  const post = pageMeta({ title: "T", path: "/thoughts/t", image: "", publishedAt: new Date("2026-05-01") });
  assert.deepEqual((post.openGraph?.images as { url: string }[])[0].url, "/og/thoughts");
  assert.equal((post.openGraph as { type: string }).type, "article");
  assert.deepEqual(pageMeta({ title: "P", path: "/photos?photo=1", image: "https://a.test/x.webp" }).openGraph?.images, ["https://a.test/x.webp"]);
});
