import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { findSavedFilm, letterboxdSlug, parseLetterboxdFeed, type FeedEntry } from "../src/lib/letterboxd";
import { htmlToText, textToReview } from "../src/lib/markdown";

const read = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

test("reads the films in a real feed and skips the lists", () => {
  const films = parseLetterboxdFeed(read("letterboxd-feed.xml"));
  assert.equal(films.length, 10);
  const wonka = films.find(f => f.slug === "wonka")!;
  assert.deepEqual([wonka.filmTitle, wonka.year, wonka.stars, wonka.rewatch], ["Wonka", "2023", 7, false]);
  assert.equal(wonka.watchedAt.toISOString(), "2026-12-23T12:00:00.000Z");
  assert.equal(htmlToText(wonka.reviewHtml), "Chocolate Al Gaib");
  assert.equal(films.filter(f => f.reviewHtml).length, 3, "only real reviews count as reviews");
  assert.ok(films.every(f => f.posterUrl.startsWith("https://a.ltrbxd.com/") && !f.reviewHtml.includes("Watched on")));
  assert.equal(films.find(f => f.slug === "charlie-and-the-chocolate-factory")!.rewatch, true);
});

test("handles spoilers, unsafe HTML and reviews without a date", () => {
  const [spoiler, undated, ...rest] = parseLetterboxdFeed(read("letterboxd-cases.xml"));
  assert.equal(rest.length, 0);
  assert.deepEqual([spoiler.hasSpoilers, spoiler.stars, spoiler.slug, spoiler.source], [true, 5, "spoiler-film", "letterboxd"]);
  assert.equal(htmlToText(spoiler.reviewHtml), "He was dead all along. Second bad good");
  assert.doesNotMatch(spoiler.reviewHtml, /script|onclick|onmouseover|spoilers/i);
  assert.match(spoiler.reviewHtml, /<b>dead<\/b>.*href="https:\/\/example\.com\/"/);
  assert.deepEqual([undated.source, undated.stars, undated.posterUrl], ["letterboxd-undated", null, ""]);
});

test("rejects anything that isn't the feed", () => {
  assert.throws(() => parseLetterboxdFeed("<html><body>Just a moment</body></html>"));
  assert.throws(() => parseLetterboxdFeed("Just a moment..."));
});

test("finds the saved row for a feed entry", () => {
  const entry = { feedGuid: "letterboxd-review-9", slug: "wonka", filmTitle: "Wonka", year: "2023", rewatch: false, watchedAt: new Date("2026-12-23T12:00:00Z") } as FeedEntry;
  const row = { feedGuid: null as string | null, slug: "", filmTitle: "wonka ", year: "2023", watchedAt: new Date("2024-01-05") };
  const find = (e: FeedEntry, r: typeof row, guids = [e.feedGuid]) => !!findSavedFilm(e, [r], new Set(guids));

  assert.ok(find(entry, { ...row, feedGuid: "letterboxd-review-9" }));
  assert.ok(find(entry, { ...row, feedGuid: "letterboxd-watch-9" }), "review added later, same number");
  assert.ok(find(entry, { ...row, feedGuid: "letterboxd-watch-5", slug: "wonka", watchedAt: entry.watchedAt }), "same film and day");
  assert.ok(!find(entry, { ...row, feedGuid: "letterboxd-watch-5", slug: "wonka", watchedAt: entry.watchedAt }, [entry.feedGuid, "letterboxd-watch-5"]), "two separate entries");
  assert.ok(find(entry, row), "typed in by hand");
  assert.ok(find(entry, { ...row, year: "" }));
  assert.ok(!find(entry, { ...row, year: "1971" }));
  assert.ok(!find({ ...entry, rewatch: true }, row), "a rewatch long after is its own entry");
});

test("takes the film from a Letterboxd link", () => {
  assert.equal(letterboxdSlug("https://letterboxd.com/film/drive-2011/"), "drive-2011");
  assert.equal(letterboxdSlug("https://letterboxd.com/someone/film/wonka/1/"), "wonka");
  assert.equal(letterboxdSlug("https://example.com/film/wonka/"), "");
});

test("a review typed by hand is saved as safe paragraphs", () => {
  assert.equal(textToReview("One <b>\n\nTwo & three "), "<p>One &lt;b&gt;</p><p>Two &amp; three</p>");
  assert.equal(textToReview("  "), "");
});
