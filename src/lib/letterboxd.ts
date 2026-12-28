import { JSDOM } from "jsdom";
import { sanitizeReview } from "@/lib/markdown";

/** One film in the feed, in the shape the Watched table stores. */
export interface FeedEntry {
  feedGuid: string;
  /** "letterboxd-undated" is a review without a diary date, so it doesn't count as a viewing. */
  source: "letterboxd" | "letterboxd-undated";
  slug: string;
  filmTitle: string;
  year: string;
  stars: number | null; // half stars, 1-10
  rewatch: boolean;
  link: string;
  posterUrl: string;
  watchedAt: Date;
  reviewHtml: string;
  hasSpoilers: boolean;
}

const USERNAME = /^[a-z0-9_]+$/i;

/** Username from a Letterboxd social link: the profile URL first, then the handle. */
export function letterboxdUsername(social: { url: string; handle: string }): string | null {
  const fromUrl = social.url.match(/letterboxd\.com\/([^/?#]+)/i)?.[1];
  const name = fromUrl ?? social.handle.trim().replace(/^@/, "");
  return USERNAME.test(name) ? name : null;
}

/** The film's part of a Letterboxd address, as in /film/wonka/. */
export function letterboxdSlug(link: string): string {
  return link.match(/letterboxd\.com\/(?:[^/]+\/)?film\/([a-z0-9-]+)/i)?.[1].toLowerCase() ?? "";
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

/** Reads the film entries, newest first. Throws if the text isn't an RSS feed. */
export function parseLetterboxdFeed(xml: string): FeedEntry[] {
  const doc = new JSDOM(xml, { contentType: "text/xml" }).window.document;
  if (doc.documentElement.tagName !== "rss") throw new Error("Not an RSS feed");
  const entries: FeedEntry[] = [];

  for (const item of doc.getElementsByTagName("item")) {
    const text = (tag: string) => item.getElementsByTagName(tag)[0]?.textContent?.trim() ?? "";

    // The feed also contains lists, which have no film title.
    const feedGuid = text("guid");
    const filmTitle = text("letterboxd:filmTitle");
    if (!filmTitle || !/^letterboxd-(watch|review)-/.test(feedGuid)) continue;

    const watchedDate = text("letterboxd:watchedDate");
    // Noon UTC, so the calendar date doesn't shift with the server's timezone.
    const watchedAt = new Date(watchedDate ? `${watchedDate}T12:00:00Z` : text("pubDate"));
    if (Number.isNaN(watchedAt.getTime())) continue;

    const body = JSDOM.fragment(text("description"));
    const poster = body.querySelector("img");
    const posterUrl = normalizePosterUrl(poster?.getAttribute("src") ?? "") ?? "";
    (poster?.closest("p") ?? poster)?.remove();

    let hasSpoilers = false;
    for (const p of [...body.querySelectorAll("p")]) {
      const line = p.textContent?.trim() ?? "";
      if (/^This review may contain spoilers/i.test(line)) { hasSpoilers = true; p.remove(); }
    }

    // Without a review the description still says "Watched on …", which isn't one.
    const isReview = feedGuid.startsWith("letterboxd-review-");
    const html = [...body.childNodes].map(n => ("outerHTML" in n ? (n as Element).outerHTML : n.textContent)).join("");
    const link = text("link");

    entries.push({
      feedGuid,
      source: watchedDate ? "letterboxd" : "letterboxd-undated",
      slug: letterboxdSlug(link),
      filmTitle,
      year: text("letterboxd:filmYear"),
      stars: Math.round(Number(text("letterboxd:memberRating")) * 2) || null,
      rewatch: text("letterboxd:rewatch") === "Yes",
      link: link.startsWith("https://letterboxd.com/") ? link : "",
      posterUrl,
      watchedAt,
      reviewHtml: isReview ? sanitizeReview(html) : "",
      hasSpoilers: isReview && hasSpoilers,
    });
  }

  return entries.sort((a, b) => b.watchedAt.getTime() - a.watchedAt.getTime());
}

export async function fetchLetterboxdFeed(username: string): Promise<FeedEntry[]> {
  const res = await fetch(`https://letterboxd.com/${username.toLowerCase()}/rss/`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => { throw new Error("Letterboxd didn't answer."); });
  if (res.status === 404) throw new Error(`Letterboxd has no public feed for "${username}".`);
  if (!res.ok) throw new Error(`Letterboxd refused the request (${res.status}).`);
  try { return parseLetterboxdFeed(await res.text()); }
  catch { throw new Error("Letterboxd sent something other than the feed."); }
}

interface SavedFilm { feedGuid: string | null; slug: string; filmTitle: string; year: string; watchedAt: Date; }

const MONTH = 31 * 24 * 60 * 60 * 1000;
const plain = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const number = (guid: string) => guid.match(/\d+$/)?.[0];

/**
 * The saved row a feed entry belongs to, if any. Besides the same guid, that is an entry whose guid
 * changed when a review was added, or a film typed in by hand before the feed had it.
 */
export function findSavedFilm<T extends SavedFilm>(entry: FeedEntry, saved: T[], feedGuids: Set<string>): T | undefined {
  return saved.find(s => s.feedGuid === entry.feedGuid)
    ?? saved.find(s => s.feedGuid && !feedGuids.has(s.feedGuid)
      && (number(s.feedGuid) === number(entry.feedGuid)
        || (!!entry.slug && s.slug === entry.slug && s.watchedAt.getTime() === entry.watchedAt.getTime())))
    ?? saved.find(s => !s.feedGuid && plain(s.filmTitle) === plain(entry.filmTitle) && (!s.year || s.year === entry.year)
      && (!entry.rewatch || Math.abs(s.watchedAt.getTime() - entry.watchedAt.getTime()) < MONTH));
}
