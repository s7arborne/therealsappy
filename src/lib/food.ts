/** Whether an address opens Google Maps, including the short links its Share button gives. */
export function isMapsUrl(value: string): boolean {
  let url: URL;
  try { url = new URL(value); } catch { return false; }
  if (url.protocol !== "https:") return false;
  if (url.hostname === "maps.app.goo.gl") return true;
  if (url.hostname === "goo.gl") return url.pathname.startsWith("/maps/");
  if (/^maps\.google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(url.hostname)) return true;
  return /^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(url.hostname) && /^\/maps(\/|$)/.test(url.pathname);
}

/** "spicy, late night" as separate tags, without blanks or repeats. */
export function splitTags(value: string): string[] {
  return [...new Set(value.split(",").map(t => t.trim()).filter(Boolean))];
}

/** Most recent visit first. Places without a date keep their order at the end. */
export function byLastVisit<T extends { visits: { date: Date }[] }>(spots: T[]): T[] {
  const last = (s: T) => Math.max(0, ...s.visits.map(v => v.date.getTime()));
  return [...spots].sort((a, b) => last(b) - last(a));
}
