/**
 * Reads the day a JPEG was taken (as yyyy-mm-dd) from its EXIF data, or null when there is none.
 * Only this one value is read. Uploads are re-drawn, so everything else, GPS included, is dropped.
 */
export function readCaptureDay(buffer: ArrayBuffer): string | null {
  try {
    const view = new DataView(buffer);
    if (view.getUint16(0) !== 0xffd8) return null;
    for (let at = 2; at + 4 < view.byteLength; ) {
      const marker = view.getUint16(at);
      if (marker === 0xffda || marker >> 8 !== 0xff) return null; // image data starts, no EXIF before it
      if (marker === 0xffe1 && view.getUint32(at + 4) === 0x45786966) return readTiff(view, at + 10);
      at += 2 + view.getUint16(at + 2);
    }
  } catch {
    // Truncated or malformed: treat it as having no date.
  }
  return null;
}

function readTiff(view: DataView, start: number): string | null {
  const little = view.getUint16(start) === 0x4949;
  const u16 = (at: number) => view.getUint16(start + at, little);
  const u32 = (at: number) => view.getUint32(start + at, little);
  const find = (ifd: number, tag: number): number | null => {
    for (let i = 0; i < u16(ifd); i++) {
      const entry = ifd + 2 + i * 12;
      if (u16(entry) === tag) return u32(entry + 8);
    }
    return null;
  };

  const exif = find(u32(4), 0x8769);
  if (exif === null) return null;
  const at = find(exif, 0x9003) ?? find(exif, 0x9004); // taken, else digitised
  if (at === null) return null;
  let text = "";
  for (let i = 0; i < 10; i++) text += String.fromCharCode(view.getUint8(start + at + i));
  const day = text.replace(/:/g, "-");
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) ? day : null;
}
