import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readCaptureDay } from "../src/lib/exif";

const file = readFileSync(new URL("./fixtures/photo-with-gps.jpg", import.meta.url));
const bytes = new Uint8Array(file).buffer;

test("reads the capture day from a JPEG", () => assert.equal(readCaptureDay(bytes), "2025-06-14"));

test("returns null without EXIF, for other files, and for truncated ones", () => {
  assert.equal(readCaptureDay(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2, 0, 0]).buffer), null);
  assert.equal(readCaptureDay(new TextEncoder().encode("not an image at all").buffer as ArrayBuffer), null);
  assert.equal(readCaptureDay(new ArrayBuffer(0)), null);
  for (let n = 0; n < 200; n++) assert.equal(readCaptureDay(bytes.slice(0, n)), null);
});
