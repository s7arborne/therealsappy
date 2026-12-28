import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseWorkshopItem, workshopId } from "../src/lib/workshop";

test("accepts Workshop addresses", () => {
  for (const url of [
    "https://steamcommunity.com/sharedfiles/filedetails/?id=3859639727",
    " https://www.steamcommunity.com/workshop/filedetails/?id=3859639727&searchtext=rain ",
  ]) assert.equal(workshopId(url), "3859639727");
});

test("rejects everything else", () => {
  for (const url of [
    "", "3859639727", "javascript:alert(1)",
    "http://steamcommunity.com/sharedfiles/filedetails/?id=1",
    "https://steamcommunity.com.evil.test/sharedfiles/filedetails/?id=1",
    "https://evil.test/steamcommunity.com/sharedfiles/filedetails/?id=1",
    "https://steamcommunity.com@evil.test/sharedfiles/filedetails/?id=1",
    "https://steamcommunity.com/id/someone/?id=1",
    "https://steamcommunity.com/sharedfiles/filedetails/?id=1x",
    "https://steamcommunity.com/sharedfiles/filedetails/",
  ]) assert.equal(workshopId(url), null, url);
});

// Saved from Steam: two Wallpaper Engine items, one Garry's Mod map, one missing item
test("reads Steam's answer", () => {
  const [a, b, otherApp, missing] = JSON.parse(readFileSync(new URL("./fixtures/steam-details.json", import.meta.url), "utf8"));
  assert.deepEqual(parseWorkshopItem(a), { title: a.title, previewUrl: a.preview_url });
  assert.ok("title" in parseWorkshopItem(b));
  assert.match((parseWorkshopItem(otherApp) as { error: string }).error, /Wallpaper Engine/);
  assert.match((parseWorkshopItem(missing) as { error: string }).error, /couldn't find/);
  assert.ok("error" in parseWorkshopItem(undefined));
});
