import assert from "node:assert/strict";
import { test } from "node:test";
import { parseIgdbGame } from "../src/lib/igdb";
import { isAllowedImage } from "../src/lib/image-hosts";
import { parseOwnedGames, steamProfile } from "../src/lib/steam";
import { parseTmdbFilm } from "../src/lib/tmdb";

// Shapes follow the services' documentation; there was no key to record live answers with.
test("reads Steam profile addresses", () => {
  assert.deepEqual(steamProfile("https://steamcommunity.com/id/s7arborne/"), { vanity: "s7arborne" });
  assert.deepEqual(steamProfile("https://steamcommunity.com/profiles/76561197960287930"), { id: "76561197960287930" });
  for (const bad of ["", "s7arborne", "https://steamcommunity.com/profiles/123", "https://evil.test/id/x/", "https://steamcommunity.com/id/x/../../y"]) {
    assert.equal(steamProfile(bad), null, bad);
  }
});

test("lists Steam games, recently played first, in hours", () => {
  const games = parseOwnedGames({ response: { game_count: 3, games: [
    { appid: 1, name: "Old", playtime_forever: 600, rtime_last_played: 5 },
    { appid: 2, name: "Recent", playtime_forever: 95, playtime_2weeks: 30, rtime_last_played: 9 },
    { appid: 3, playtime_forever: 10 },
  ] } });
  assert.deepEqual(games.map(g => [g.name, g.hours]), [["Recent", 1.6], ["Old", 10]]);
});

test("explains a hidden Steam library", () => {
  for (const json of [{ response: {} }, { response: { game_count: 0 } }, {}, null]) assert.throws(() => parseOwnedGames(json), /Game details to Public/);
});

test("reads IGDB and TMDB results", () => {
  assert.deepEqual(parseIgdbGame({ id: 7, name: "Celeste", first_release_date: 1516838400, cover: { image_id: "co3byy" }, genres: [{ name: "Platform" }, { name: "Indie" }], platforms: [{ name: "PC (Microsoft Windows)", abbreviation: "PC" }, { name: "Nintendo Switch", abbreviation: "Switch" }] }),
    { igdbId: 7, title: "Celeste", year: "2018", genre: "Platform, Indie", platform: "PC, Switch", coverUrl: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co3byy.jpg" });
  assert.deepEqual(parseIgdbGame({ id: 8, name: "Bare" }), { igdbId: 8, title: "Bare", year: "", genre: "", platform: "", coverUrl: "" });
  assert.deepEqual(parseTmdbFilm({ id: 118, title: "Wonka", release_date: "2023-12-06", poster_path: "/a.jpg" }),
    { tmdbId: 118, title: "Wonka", year: "2023", posterUrl: "https://image.tmdb.org/t/p/w500/a.jpg" });
  assert.equal(parseTmdbFilm({}), null);
});

test("only allows pictures from known hosts", () => {
  assert.ok(isAllowedImage("https://abc.public.blob.vercel-storage.com/uploads/a.webp"));
  assert.ok(isAllowedImage("https://images.igdb.com/a.jpg"));
  for (const bad of ["http://images.igdb.com/a.jpg", "https://images.igdb.com.evil.test/a.jpg", "https://public.blob.vercel-storage.com.evil.test/", "nope"]) assert.ok(!isAllowedImage(bad), bad);
});
