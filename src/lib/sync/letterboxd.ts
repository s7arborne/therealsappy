import { db } from "@/lib/db";
import { getLetterboxdUsername } from "@/lib/content";
import { fetchLetterboxdFeed, findSavedFilm } from "@/lib/letterboxd";
import { starsText } from "@/lib/stars";

const differs = (row: object, data: object) =>
  JSON.stringify(data) !== JSON.stringify({ ...data, ...Object.fromEntries(Object.entries(row).filter(([k]) => k in data)) });

/**
 * Copies the feed into the Watched table. Rows are only ever added or refreshed, so films stay
 * after they drop off the feed. Notes and visibility set in admin are left alone.
 */
export async function syncLetterboxd(): Promise<{ message: string; changed: boolean }> {
  const username = await getLetterboxdUsername();
  if (!username) throw new Error("Add your Letterboxd link under Settings → Social Links.");

  const entries = await fetchLetterboxdFeed(username);
  const saved = await db.watched.findMany();
  const guids = new Set(entries.map(e => e.feedGuid));
  let added = 0, updated = 0;

  // Oldest first, so a film added by hand is matched to its first viewing.
  for (const entry of entries.reverse()) {
    const data = { ...entry, rating: starsText(entry.stars) };
    const row = findSavedFilm(entry, saved, guids);
    if (!row) {
      saved.push(await db.watched.create({ data }));
      // Letterboxd takes a film off the watchlist once it's logged.
      if (entry.slug) await db.watchlistFilm.deleteMany({ where: { slug: entry.slug } });
      added++;
    } else if (differs(row, data)) {
      Object.assign(row, await db.watched.update({ where: { id: row.id }, data }));
      updated++;
    }
  }
  return { message: added || updated ? `${added} added, ${updated} updated` : "Already up to date", changed: added + updated > 0 };
}
