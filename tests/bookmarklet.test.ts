import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { bookmarklet } from "../src/app/admin/(auth)/letterboxd/bookmarklet";

const film = (n: number, ready = true) =>
  `<div data-item-slug="film-${n}" data-item-name="Film ${n} (2020)"><img src="${ready ? `https://a.ltrbxd.com/resized/film-poster/${n}-0-125-0-187-crop.jpg` : "https://s.ltrbxd.com/empty.png"}"></div>`;

/** Runs the bookmark on a made-up page and returns what it sent to admin, or the message it showed. */
function click(path: string, html: string) {
  const { window } = new JSDOM(html, { url: `https://letterboxd.com${path}` });
  let sent: string | null = null, message = "";
  const code = decodeURIComponent(bookmarklet("Someone", "https://site.test").replace(/^javascript:/, ""));
  new Function("location", "document", "window", "alert", "prompt", code)(
    window.location, window.document, { open: (url: string) => { sent = url; return {}; } }, (m: string) => { message = m; }, () => {});
  if (sent === null) return { message };
  assert.ok((sent as string).startsWith("https://site.test/admin/letterboxd#copied="));
  return { message, data: JSON.parse(decodeURIComponent((sent as string).split("#copied=")[1])) };
}

test("the bookmark sends the newest watchlist films in order", () => {
  const { data } = click("/someone/watchlist/", Array.from({ length: 28 }, (_, i) => film(i, i < 9)).join(""));
  assert.deepEqual(data.watchlist.map((f: { slug: string }) => f.slug), Array.from({ length: 9 }, (_, i) => `film-${i}`));
  assert.deepEqual(data.favorites, []);
});

test("the bookmark reads the Top 4 without touching the watchlist", () => {
  const { data } = click("/someone/", `<section id="favourites">${[1, 2, 3, 4].map(n => film(n)).join("")}</section>${film(5)}`);
  assert.equal(data.favorites.length, 4);
  assert.equal(data.posters.length, 5);
  assert.equal("watchlist" in data, false);
});

test("the bookmark refuses pages it would misread", () => {
  assert.match(click("/other/watchlist/", film(1)).message, /Open letterboxd.com\/someone/);
  assert.match(click("/someone/watchlist/by/popular/", film(1)).message, /without sorting/);
  assert.match(click("/someone/watchlist/", film(1) + film(2, false)).message, /still loading/);
});
