import { JSDOM } from "jsdom";

export interface WatchedEntry {
  id: string;
  filmTitle: string;
  year: string;
  rating: string;
  note: string;
  link: string;
  posterUrl: string;
  watchedAt: Date;
}

export interface DiaryEntry extends WatchedEntry {
  slug: string;
}

const USERNAME = /^[a-z0-9_]+$/i;

/** Username from a Letterboxd social link: the profile URL first, then the handle. */
export function letterboxdUsername(social: { url: string; handle: string }): string | null {
  const fromUrl = social.url.match(/letterboxd\.com\/([^/?#]+)/i)?.[1];
  const name = fromUrl ?? social.handle.trim().replace(/^@/, "");
  return USERNAME.test(name) ? name : null;
}

function stars(rating: string): string {
  const n = Number(rating);
  if (!n) return "";
  return "★".repeat(Math.floor(n)) + (n % 1 ? "½" : "");
}

/**
 * Checks that a URL is an image on Letterboxd's CDN and asks for it at 600x900,
 * whatever size it was copied at. Returns null for anything else.
 */
export function normalizePosterUrl(input: string): string | null {
  let url: URL;
  try { url = new URL(input.trim()); } catch { return null; }
  if (url.protocol !== "https:" || url.host !== "a.ltrbxd.com" || !url.pathname.startsWith("/resized/")) return null;
  url.pathname = url.pathname.replace(/-0-\d+-0-\d+-crop/, "-0-600-0-900-crop");
  return url.toString();
}

export function parseLetterboxdFeed(xml: string): DiaryEntry[] {
  const doc = new JSDOM(xml, { contentType: "text/xml" }).window.document;
  const entries: DiaryEntry[] = [];

  for (const item of doc.getElementsByTagName("item")) {
    const text = (tag: string) => item.getElementsByTagName(tag)[0]?.textContent?.trim() ?? "";

    // The feed also contains lists and undated reviews; only diary entries have a watched date.
    const watchedDate = text("letterboxd:watchedDate");
    const filmTitle = text("letterboxd:filmTitle");
    if (!watchedDate || !filmTitle) continue;

    const body = JSDOM.fragment(text("description"));
    const paragraphs = [...body.querySelectorAll("p")].map(p => p.textContent?.trim() ?? "").filter(Boolean);
    const hasSpoilers = paragraphs.some(p => /^This review may contain spoilers/i.test(p));
    const review = paragraphs.filter(p => !/^Watched on \w+ \w+ \d{1,2}, \d{4}\.?$/.test(p)).join(" ");

    const link = text("link");
    const slug = link.match(/\/film\/([^/]+)/)?.[1] ?? "";

    entries.push({
      id: text("guid") || link,
      slug,
      filmTitle,
      year: text("letterboxd:filmYear"),
      rating: stars(text("letterboxd:memberRating")),
      note: hasSpoilers ? "" : review,
      link,
      posterUrl: body.querySelector("img")?.getAttribute("src") ?? "",
      // Noon UTC, so the calendar date doesn't shift with the server's timezone.
      watchedAt: new Date(`${watchedDate}T12:00:00Z`),
    });
  }

  return entries.sort((a, b) => b.watchedAt.getTime() - a.watchedAt.getTime());
}

/** Recent diary entries from the public RSS feed, or null if it can't be read. */
export async function fetchLetterboxdDiary(username: string): Promise<DiaryEntry[] | null> {
  try {
    const res = await fetch(`https://letterboxd.com/${username.toLowerCase()}/rss/`, {
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.warn(`Letterboxd feed for "${username}" returned ${res.status}`);
      return null;
    }
    return parseLetterboxdFeed(await res.text());
  } catch (e) {
    console.warn(`Letterboxd feed for "${username}" failed:`, e);
    return null;
  }
}
