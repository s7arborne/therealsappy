import assert from "node:assert/strict";
import { test } from "node:test";
import { byCategory } from "../src/lib/apps";
import { byLastVisit, isMapsUrl, splitTags } from "../src/lib/food";
import { fetchPublic, isPublicAddress } from "../src/lib/public-fetch";
import { appStoreId, parseSiteInfo } from "../src/lib/site-info";

test("accepts only Google Maps links", () => {
  for (const ok of ["https://maps.app.goo.gl/abc123", "https://goo.gl/maps/abc", "https://www.google.com/maps/place/X/@1,2,17z", "https://www.google.co.in/maps?q=x", "https://maps.google.com/?cid=1"]) assert.ok(isMapsUrl(ok), ok);
  for (const bad of ["", "maps", "http://maps.app.goo.gl/a", "https://goo.gl/x", "https://google.com.evil.test/maps", "https://www.google.com/mapsevil", "https://evil.test/maps/", "javascript:alert(1)"]) assert.ok(!isMapsUrl(bad), bad);
});

test("sorts places by last visit and splits tags", () => {
  const spot = (id: string, ...days: string[]) => ({ id, visits: days.map(d => ({ date: new Date(d) })) });
  assert.deepEqual(byLastVisit([spot("none"), spot("old", "2025-01-01"), spot("new", "2024-01-01", "2026-01-01"), spot("none2")]).map(s => s.id), ["new", "old", "none", "none2"]);
  assert.deepEqual(splitTags(" spicy, late night,,spicy "), ["spicy", "late night"]);
});

test("groups apps by category in list order", () => {
  const groups = byCategory([{ n: 1, category: "Code" }, { n: 2, category: "" }, { n: 3, category: "Code" }]);
  assert.deepEqual(groups.map(([c, a]) => [c, a.map(x => x.n)]), [["Code", [1, 3]], ["Other", [2]]]);
});

test("reads a site's name and icons, largest first, without SVG", () => {
  const html = `<title>Acme Notes - The best notes</title><link rel="icon" type="image/svg+xml" href="/i.svg"><link rel="shortcut icon" href="/s.ico"><link rel="apple-touch-icon" href="touch.png"><link rel="icon" sizes="512x512" href="https://cdn.test/big.png"><link rel="mask-icon" href="/mask.png">`;
  assert.deepEqual(parseSiteInfo(html, "https://acme.test/app/"), {
    name: "Acme Notes",
    icons: ["https://cdn.test/big.png", "https://acme.test/app/touch.png", "https://acme.test/s.ico", "https://acme.test/apple-touch-icon.png", "https://acme.test/favicon.ico"],
  });
  assert.equal(parseSiteInfo(`<meta property="og:site_name" content="Acme"><title>x</title>`, "https://acme.test/").name, "Acme");
  assert.deepEqual(parseSiteInfo(`<meta property="og:title" content="Acme - Apps on Google Play"><meta property="og:image" content="https://play-lh.googleusercontent.com/x">`, "https://play.google.com/store/apps/details?id=a"),
    { name: "Acme", icons: ["https://play-lh.googleusercontent.com/x"] });
  assert.deepEqual(appStoreId("https://apps.apple.com/in/app/acme/id123456?mt=8"), { id: "123456", country: "in" });
  assert.equal(appStoreId("https://acme.test/app/id1"), null);
});

test("never connects to private addresses", async () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255", "::1", "::ffff:127.0.0.1", "fd00::1", "fe80::1", "2002:7f00:1::", "64:ff9b::7f00:1", "nope"]) assert.ok(!isPublicAddress(ip), ip);
  for (const ip of ["1.1.1.1", "172.32.0.1", "2606:4700::1111"]) assert.ok(isPublicAddress(ip), ip);
  for (const url of ["https://localhost/", "https://127.0.0.1/", "https://2130706433/", "https://[::1]/", "http://example.com/", "https://example.com:8443/", "https://user@example.com/", "file:///etc/passwd"]) await assert.rejects(fetchPublic(url, 1000));
});
