import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { open, seal } from "../src/lib/secret-box";
import {
  authorizeUrl, connectionExpiry, ConnectionEnded, expiresSoon, parsePlaylists, parseProfile, parseTopTracks, playlistUrl, redirectUri, tokenError,
} from "../src/lib/spotify";

// Shapes follow Spotify's documentation; there was no account to record live answers with.
const saved = JSON.parse(readFileSync(new URL("./fixtures/spotify.json", import.meta.url), "utf8"));

test("only an expired or revoked token counts as ended", () => {
  const { expired, ...others } = saved.tokenErrors;
  assert.ok(tokenError(expired.status, expired.body) instanceof ConnectionEnded);
  for (const [name, e] of Object.entries<{ status: number; body: unknown }>(others)) assert.ok(!(tokenError(e.status, e.body) instanceof ConnectionEnded), name);
  assert.match(tokenError(400, saved.tokenErrors.badKeys.body).message, /SPOTIFY_CLIENT_ID/);
});

test("a connection ends 180 days after approval and warns 14 days before", () => {
  const ends = connectionExpiry(new Date("2026-01-01T00:00:00Z"));
  assert.equal(ends.toISOString(), "2026-06-30T00:00:00.000Z");
  assert.ok(!expiresSoon(ends, new Date("2026-06-15T23:59:00Z")));
  assert.ok(expiresSoon(ends, new Date("2026-06-16T00:00:00Z")));
  assert.ok(expiresSoon(ends, new Date("2026-08-01T00:00:00Z")));
});

test("encrypts secrets so they can't be read, changed or reused elsewhere", () => {
  process.env.TOKEN_ENCRYPTION_KEY = "a-test-key-that-is-long-enough-123456";
  const box = seal("refresh-token", "spotify");
  assert.ok(!box.includes("refresh-token") && box !== seal("refresh-token", "spotify"));
  assert.equal(open(box, "spotify"), "refresh-token");
  assert.throws(() => open(box, "steam"));
  const [v, iv, tag, data] = box.split(".");
  assert.throws(() => open([v, iv, tag, (data[0] === "A" ? "B" : "A") + data.slice(1)].join("."), "spotify"));
  assert.throws(() => open([v, iv, tag.slice(0, 6), data].join("."), "spotify"));
  process.env.TOKEN_ENCRYPTION_KEY = "another-test-key-that-is-long-enough-1";
  assert.throws(() => open(box, "spotify"));
  process.env.TOKEN_ENCRYPTION_KEY = "short";
  assert.throws(() => seal("x", "spotify"), /32 characters/);
});

test("builds the addresses Spotify accepts", () => {
  assert.equal(redirectUri("http://localhost:3000"), "http://127.0.0.1:3000/api/admin/spotify/callback");
  assert.equal(redirectUri("https://real.sappy.wiki/"), "https://real.sappy.wiki/api/admin/spotify/callback");
  process.env.SPOTIFY_CLIENT_ID = "id";
  assert.equal(new URL(authorizeUrl("s", false)).searchParams.get("scope"), "user-top-read");
  assert.equal(new URL(authorizeUrl("s", true)).searchParams.get("scope"), "user-top-read playlist-read-private");
});

test("reads profile, songs and playlists, keeping only Spotify's own addresses", () => {
  assert.deepEqual(parseProfile(saved.profile), { id: "someone", name: "Someone", url: "https://open.spotify.com/user/someone", imageUrl: "https://i.scdn.co/image/big" });
  assert.deepEqual(parseTopTracks(saved.topTracks).map(t => [t.rank, t.title, t.artist, t.artUrl]), [[1, "First", "A, B", "https://i.scdn.co/image/300"], [2, "Second", "", ""]]);
  assert.deepEqual(parsePlaylists(saved.playlists).map(p => [p.title, p.coverUrl, p.isPrivate]), [["Mix", "https://mosaic.scdn.co/640/x", true], ["Empty", "", false]]);
  assert.deepEqual(parseTopTracks({}), []);
});

test("cleans playlist links", () => {
  const id = "37i9dQZF1DXcBWIGoYBM5M";
  for (const ok of [`https://open.spotify.com/playlist/${id}?si=abc`, `https://open.spotify.com/intl-de/playlist/${id}`]) assert.equal(playlistUrl(ok), `https://open.spotify.com/playlist/${id}`);
  for (const bad of ["", `https://open.spotify.com/album/${id}`, `https://open.spotify.com.evil.test/playlist/${id}`, `http://open.spotify.com/playlist/${id}`]) assert.equal(playlistUrl(bad), null, bad);
});
