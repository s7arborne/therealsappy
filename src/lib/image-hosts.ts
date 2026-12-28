/** Places the site may show pictures from. Next needs the list, and saved addresses are checked against it. */
export const IMAGE_HOSTS = [
  "**.public.blob.vercel-storage.com", // uploads
  "a.ltrbxd.com", // Letterboxd posters
  "image.tmdb.org", // film posters from TMDB
  "images.igdb.com", // game covers from IGDB
  "cdn.cloudflare.steamstatic.com", // game covers from Steam
];

export function isAllowedImage(value: string): boolean {
  let url: URL;
  try { url = new URL(value); } catch { return false; }
  return url.protocol === "https:" && IMAGE_HOSTS.some(h => (h.startsWith("**.") ? url.hostname.endsWith(h.slice(2)) : url.hostname === h));
}
