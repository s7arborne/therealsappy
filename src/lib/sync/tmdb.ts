import { db } from "@/lib/db";
import { checkTmdb, getFilm } from "@/lib/tmdb";

/** Refreshes Top 4 details that came from TMDB, whose terms don't allow copies older than six months. */
export async function syncTmdb(): Promise<{ message: string; changed: boolean }> {
  await checkTmdb();
  const films = await db.favoriteFilm.findMany({ where: { tmdbId: { not: null } } });
  let changed = false;
  for (const film of films) {
    const fresh = await getFilm(film.tmdbId!);
    if (!fresh) continue;
    const fromTmdb = film.posterUrl.startsWith("https://image.tmdb.org/");
    const data = { filmTitle: fresh.title, year: fresh.year, posterUrl: fromTmdb && fresh.posterUrl ? fresh.posterUrl : film.posterUrl };
    if (data.filmTitle === film.filmTitle && data.year === film.year && data.posterUrl === film.posterUrl) continue;
    await db.favoriteFilm.update({ where: { slug: film.slug }, data });
    changed = true;
  }
  return { message: "Connected", changed };
}
