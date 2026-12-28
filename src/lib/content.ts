import { db } from "@/lib/db";
import { fetchLetterboxdDiary, letterboxdUsername, type DiaryEntry, type WatchedEntry } from "@/lib/letterboxd";

export async function getSiteSettings() {
  return db.siteSettings.findFirst({ where: { id: "default" } });
}

export async function getSocials() {
  return db.social.findMany({ where: { visible: true }, orderBy: { order: "asc" } });
}

export async function getUpdates() {
  return db.update.findMany({ where: { visible: true }, orderBy: { order: "asc" } });
}

export async function getProjects() {
  return db.project.findMany({ where: { visible: true }, orderBy: { order: "asc" } });
}

export async function getGames() {
  return db.game.findMany({ where: { visible: true }, orderBy: { order: "asc" } });
}

const WATCHED_LIMIT = 6;

export async function getLetterboxdUsername(): Promise<string | null> {
  const social = await db.social.findFirst({
    where: { platform: { equals: "letterboxd", mode: "insensitive" } },
    orderBy: { order: "asc" },
  });
  return social ? letterboxdUsername(social) : null;
}

/** Diary entries with custom posters applied; `custom` marks the ones that have one. */
export async function getLetterboxdDiary(username: string): Promise<(DiaryEntry & { custom: boolean })[]> {
  const [diary, posters] = await Promise.all([fetchLetterboxdDiary(username), db.letterboxdPoster.findMany()]);
  const bySlug = new Map(posters.map(p => [p.slug, p.posterUrl]));
  return (diary ?? []).map(e => ({ ...e, posterUrl: bySlug.get(e.slug) ?? e.posterUrl, custom: bySlug.has(e.slug) }));
}

export async function getFavoriteFilms() {
  return db.favoriteFilm.findMany({ orderBy: { order: "asc" } });
}

// Letterboxd diary when the integration is on; the entries managed in admin otherwise,
// or when the feed is empty or unavailable.
export async function getWatched(): Promise<WatchedEntry[]> {
  const [settings, username] = await Promise.all([getSiteSettings(), getLetterboxdUsername()]);

  if (settings?.letterboxdEnabled && username) {
    const diary = await getLetterboxdDiary(username);
    if (diary.length) return diary.slice(0, WATCHED_LIMIT);
  }

  const manual = await db.watched.findMany({ where: { visible: true }, orderBy: { watchedAt: "desc" }, take: WATCHED_LIMIT });
  return manual.map(w => ({ ...w, posterUrl: "" }));
}

export async function getAlbums() {
  return db.album.findMany({ where: { visible: true, photos: { some: { visible: true } } }, orderBy: { order: "asc" } });
}

export async function getPhotos() {
  return db.photo.findMany({ where: { visible: true }, orderBy: [{ order: "asc" }, { createdAt: "desc" }], include: { media: true } });
}

export async function getPhoto(id: string) {
  return db.photo.findFirst({ where: { id, visible: true }, include: { media: true } });
}

export async function getWallpapers() {
  return db.wallpaper.findMany({ where: { visible: true }, orderBy: [{ order: "asc" }, { createdAt: "desc" }], include: { media: true } });
}

export async function getPublishedThoughts() {
  return db.thought.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" } });
}

export async function getThought(slug: string) {
  return db.thought.findUnique({ where: { slug, published: true } });
}

export async function getLatestThought() {
  return db.thought.findFirst({ where: { published: true }, orderBy: { publishedAt: "desc" } });
}

export async function getCounts() {
  const [updates, projects, games, watched, thoughts, photos, wallpapers] = await Promise.all([
    db.update.count({ where: { visible: true } }),
    db.project.count({ where: { visible: true } }),
    db.game.count({ where: { visible: true } }),
    db.watched.count({ where: { visible: true } }),
    db.thought.count({ where: { published: true } }),
    db.photo.count({ where: { visible: true } }),
    db.wallpaper.count({ where: { visible: true } }),
  ]);
  return { updates, projects, games, watched, thoughts, photos, wallpapers };
}
