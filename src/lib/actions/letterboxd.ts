"use server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { isAllowedImage } from "@/lib/image-hosts";
import { letterboxdSlug, normalizePosterUrl } from "@/lib/letterboxd";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";
import { getFilm, searchFilms, tmdbReady, type FilmMatch } from "@/lib/tmdb";
import { z } from "zod";

type Result = { ok: true; message: string } | { ok: false; error: string };

const Slug = z.string().regex(/^[a-z0-9-]+$/).max(200);

// What the "Copy my posters" bookmark puts on the clipboard.
const ImportSchema = z.object({
  posters: z.array(z.object({ slug: Slug, url: z.string().max(500), custom: z.boolean() })).max(300),
  favorites: z.array(z.object({ slug: Slug, name: z.string().min(1).max(300), url: z.string().max(500) })).max(4),
});

export async function importFromLetterboxd(text: string): Promise<Result> {
  await requireAdmin();

  let json: unknown;
  try { json = JSON.parse(text); } catch { json = null; }
  const parsed = ImportSchema.safeParse(json);
  if (!parsed.success) return { ok: false, error: "That isn't the text the bookmark copies. Click the bookmark on Letterboxd and paste again." };

  const seen = new Map<string, string | null>();
  for (const p of parsed.data.posters) {
    const url = normalizePosterUrl(p.url);
    if (!url) return { ok: false, error: `Unexpected poster address for ${p.slug}.` };
    // A film can appear twice on the page, e.g. in a list; its custom poster wins.
    if (p.custom || !seen.has(p.slug)) seen.set(p.slug, p.custom ? url : null);
  }
  const custom = [...seen].flatMap(([slug, posterUrl]) => (posterUrl ? [{ slug, posterUrl }] : []));

  const favorites = parsed.data.favorites.map((f, order) => {
    const [, filmTitle, year] = f.name.match(/^(.*?)(?: \((\d{4})\))?$/) ?? [];
    return { slug: f.slug, filmTitle: filmTitle || f.name, year: year ?? "", posterUrl: normalizePosterUrl(f.url) ?? "", order };
  });
  if (favorites.some(f => !f.posterUrl)) return { ok: false, error: "Unexpected poster address in your Top 4." };

  const replaced = favorites.length ? await db.favoriteFilm.findMany() : [];
  // Films seen with their default poster lose any custom one saved earlier.
  await db.$transaction([
    db.letterboxdPoster.deleteMany({ where: { slug: { in: [...seen.keys()] } } }),
    db.letterboxdPoster.createMany({ data: custom }),
    ...(favorites.length ? [db.favoriteFilm.deleteMany(), db.favoriteFilm.createMany({ data: favorites })] : []),
  ]);
  await releaseImages(...replaced.map(f => f.posterUrl));
  revalidateSite();
  return { ok: true, message: `Imported ${custom.length} custom posters${favorites.length ? " and your Top 4" : ""}` };
}

export async function savePoster(slug: string, input: string): Promise<Result> {
  await requireAdmin();
  const posterUrl = normalizePosterUrl(input);
  if (!posterUrl) return { ok: false, error: "Use a poster address starting with https://a.ltrbxd.com/resized/" };

  const id = Slug.parse(slug);
  const res = await fetch(posterUrl, { signal: AbortSignal.timeout(8000), cache: "no-store" }).catch(() => null);
  if (!res?.ok || !res.headers.get("content-type")?.startsWith("image/")) return { ok: false, error: "That address didn't load an image." };

  await db.letterboxdPoster.upsert({ where: { slug: id }, create: { slug: id, posterUrl }, update: { posterUrl } });
  revalidateSite();
  return { ok: true, message: "Poster saved" };
}

export async function resetPoster(slug: string): Promise<Result> {
  await requireAdmin();
  await db.letterboxdPoster.deleteMany({ where: { slug: Slug.parse(slug) } });
  revalidateSite();
  return { ok: true, message: "Using the default poster" };
}

// ---------- Top 4 ----------

export async function findFilms(query: string): Promise<{ films: FilmMatch[] } | { error: string }> {
  await requireAdmin();
  const q = z.string().trim().min(1).max(200).parse(query);
  if (!tmdbReady()) return { error: "TMDB isn't set up yet. See Integrations." };
  try { return { films: await searchFilms(q) }; }
  catch (e) { return { error: e instanceof Error ? e.message : "The search failed." }; }
}

async function addFavorite(film: { slug: string; filmTitle: string; year: string; posterUrl: string; tmdbId?: number }): Promise<Result> {
  const films = await db.favoriteFilm.findMany();
  if (films.length >= 4) return { ok: false, error: "You already have four. Remove one first." };
  if (films.some(f => f.slug === film.slug || (film.tmdbId && f.tmdbId === film.tmdbId) || (f.filmTitle === film.filmTitle && f.year === film.year))) return { ok: false, error: "That film is already in your Top 4." };
  await db.favoriteFilm.create({ data: { ...film, order: Math.max(-1, ...films.map(f => f.order)) + 1 } });
  revalidateSite();
  return { ok: true, message: `Added ${film.filmTitle}` };
}

export async function addFavoriteFromTmdb(tmdbId: number): Promise<Result> {
  await requireAdmin();
  const id = z.number().int().positive().parse(tmdbId);
  let film: FilmMatch | null;
  try { film = await getFilm(id); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "TMDB couldn't be reached." }; }
  if (!film?.posterUrl) return { ok: false, error: "TMDB has no poster for that film. Add it by hand instead." };
  return addFavorite({ slug: `tmdb-${id}`, filmTitle: film.title, year: film.year, posterUrl: film.posterUrl, tmdbId: id });
}

const ManualFilm = z.object({
  filmTitle: z.string().trim().min(1).max(300),
  year: z.string().trim().regex(/^(\d{4})?$/),
  link: z.string().trim(),
  posterUrl: z.string().trim(),
});

export async function addFavoriteByHand(input: z.infer<typeof ManualFilm>): Promise<Result> {
  await requireAdmin();
  const parsed = ManualFilm.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Give the film a title, and a four-digit year or none." };
  const { link, ...film } = parsed.data;
  const slug = letterboxdSlug(link);
  if (!slug) return { ok: false, error: "Paste the film's Letterboxd address, like https://letterboxd.com/film/wonka/" };
  const posterUrl = normalizePosterUrl(film.posterUrl) ?? film.posterUrl;
  if (!isAllowedImage(posterUrl)) return { ok: false, error: "Upload a poster first." };
  return addFavorite({ ...film, slug, posterUrl });
}

export async function removeFavorite(slug: string): Promise<Result> {
  await requireAdmin();
  const film = await db.favoriteFilm.delete({ where: { slug: Slug.parse(slug) } });
  await releaseImages(film.posterUrl);
  revalidateSite();
  return { ok: true, message: `Removed ${film.filmTitle}` };
}

export async function reorderFavorites(slugs: string[]): Promise<Result> {
  await requireAdmin();
  await db.$transaction(z.array(Slug).max(4).parse(slugs).map((slug, order) => db.favoriteFilm.update({ where: { slug }, data: { order } })));
  revalidateSite();
  return { ok: true, message: "Order updated" };
}
