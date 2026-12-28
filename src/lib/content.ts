import { cache } from "react";
import { db } from "@/lib/db";
import type { Pick } from "@/lib/music";
import { arrangeSections } from "@/lib/home";
import type { Watched } from "@prisma/client";
import { letterboxdUsername } from "@/lib/letterboxd";
import type { Profile } from "@/lib/spotify";

// The layout and the pages both ask for these, so they are read once per request.
export const getSiteSettings = cache(() => db.siteSettings.findFirst({ where: { id: "default" } }));

export const getSocials = cache(() => db.social.findMany({ where: { visible: true }, orderBy: { order: "asc" } }));

export async function getHomeSections() {
  return arrangeSections(await db.homeSection.findMany());
}

export async function getUpdates() {
  return db.update.findMany({ where: { visible: true }, orderBy: { order: "asc" } });
}

export async function getProjects() {
  return db.project.findMany({ where: { visible: true }, orderBy: [{ featured: "desc" }, { order: "asc" }] });
}

export async function getProject(slug: string) {
  return db.project.findFirst({ where: { slug, visible: true }, include: { caseStudies: { where: { visible: true }, orderBy: { order: "asc" } } } });
}

export async function getGames() {
  return db.game.findMany({ where: { visible: true, slug: { not: null } }, orderBy: { order: "asc" } });
}

export async function getGame(slug: string) {
  return db.game.findFirst({ where: { slug, visible: true }, include: { logs: { orderBy: { date: "desc" } } } });
}

export async function getGameLogs(take: number) {
  return db.gameLog.findMany({ where: { game: { visible: true, slug: { not: null } } }, orderBy: { date: "desc" }, take, include: { game: true } });
}

export async function getLetterboxdUsername(): Promise<string | null> {
  const social = await db.social.findFirst({
    where: { platform: { equals: "letterboxd", mode: "insensitive" } },
    orderBy: { order: "asc" },
  });
  return social ? letterboxdUsername(social) : null;
}

/** Swaps in custom posters; `custom` marks the films that have one. */
export async function withCustomPosters(films: Watched[]): Promise<(Watched & { custom: boolean })[]> {
  const bySlug = new Map((await db.letterboxdPoster.findMany()).map(p => [p.slug, p.posterUrl]));
  return films.map(f => ({ ...f, posterUrl: bySlug.get(f.slug) ?? f.posterUrl, custom: bySlug.has(f.slug) }));
}

export async function getFavoriteFilms() {
  return db.favoriteFilm.findMany({ orderBy: { order: "asc" } });
}

/** The newest films on the watchlist. Hidden with the rest while Letterboxd is turned off. */
export async function getWatchlist() {
  const settings = await getSiteSettings();
  return settings?.letterboxdEnabled ? db.watchlistFilm.findMany({ orderBy: { order: "asc" }, take: 4 }) : [];
}

/** The last four viewings with a poster, and the last four reviews. */
export function latestFilms(films: Watched[]) {
  return {
    recent: films.filter(f => f.posterUrl && f.source !== "letterboxd-undated").slice(0, 4),
    reviews: films.filter(f => f.reviewHtml).slice(0, 4),
  };
}

/** Watched films, newest first. With Letterboxd turned off, only the ones added by hand. */
export async function getWatched(take?: number): Promise<Watched[]> {
  const settings = await getSiteSettings();
  const films = await db.watched.findMany({
    where: { visible: true, ...(settings?.letterboxdEnabled ? {} : { feedGuid: null }) },
    orderBy: [{ watchedAt: "desc" }, { feedGuid: "desc" }],
    take,
  });
  return withCustomPosters(films);
}

export async function getAlbums() {
  return db.album.findMany({ where: { visible: true, photos: { some: { visible: true } } }, orderBy: { order: "asc" } });
}

export async function getPhotos() {
  return db.photo.findMany({ where: { visible: true }, orderBy: [{ order: "asc" }, { createdAt: "desc" }], include: { media: true } });
}

export async function getHomePhotos() {
  return db.photo.findMany({ where: { visible: true }, orderBy: [{ featured: "desc" }, { order: "asc" }, { createdAt: "desc" }], take: 4, include: { media: true } });
}

export async function getPhoto(id: string) {
  return db.photo.findFirst({ where: { id, visible: true }, include: { media: true } });
}

export async function getWallpapers() {
  return db.wallpaper.findMany({ where: { visible: true }, orderBy: [{ order: "asc" }, { createdAt: "desc" }], include: { media: true } });
}

export async function getFoodSpots() {
  return db.foodSpot.findMany({
    where: { visible: true },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    include: { visits: { orderBy: { date: "desc" } } },
  });
}

export async function getApps() {
  return db.appItem.findMany({ where: { visible: true }, orderBy: [{ order: "asc" }, { name: "asc" }] });
}

export async function getPortfolio() {
  const visible = { where: { visible: true } };
  const [profile, caseStudies, experience, skills] = await Promise.all([
    db.portfolioProfile.findUnique({ where: { id: "default" } }),
    db.caseStudy.findMany({ ...visible, orderBy: { order: "asc" } }),
    db.experience.findMany({ ...visible, orderBy: { startedAt: "desc" } }),
    db.skill.findMany({ ...visible, orderBy: { order: "asc" } }),
  ]);
  return { profile, caseStudies, experience, skills };
}

export async function getCaseStudy(slug: string) {
  return db.caseStudy.findFirst({ where: { slug, visible: true }, include: { project: true } });
}

/** The stored sizes of a case study's images, in the order they were arranged. */
export async function getCaseStudyImages(urls: string[]) {
  const media = await db.media.findMany({ where: { displayUrl: { in: urls } } });
  return urls.flatMap(u => media.find(m => m.displayUrl === u) ?? []);
}

/** Everything the music page shows. It comes from the last sync, never from Spotify directly. */
export const getMusic = cache(async () => {
  const [row, social, playlists, songs] = await Promise.all([
    db.integration.findUnique({ where: { key: "spotify" }, select: { data: true } }),
    db.social.findFirst({ where: { platform: "spotify", visible: true } }),
    db.playlist.findMany({ where: { visible: true }, orderBy: { order: "asc" } }),
    db.song.findMany({ where: { visible: true }, orderBy: { order: "asc" } }),
  ]);
  const profile = (row?.data as { profile?: Profile } | undefined)?.profile ?? null;
  return {
    profile, profileUrl: social?.url ?? "",
    songs: songs.map((s): Pick => ({ id: s.id, kind: "song", title: s.title, by: s.artist, url: s.url, art: s.artUrl })),
    playlists: playlists.map((p): Pick => ({ id: p.id, kind: "playlist", title: p.title, by: "Playlist", url: p.url, art: p.coverUrl })),
  };
});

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
  const [updates, projects, games, watched, thoughts, photos, wallpapers, food, apps, music, caseStudies] = await Promise.all([
    db.update.count({ where: { visible: true } }),
    db.project.count({ where: { visible: true } }),
    db.game.count({ where: { visible: true } }),
    db.watched.count({ where: { visible: true } }),
    db.thought.count({ where: { published: true } }),
    db.photo.count({ where: { visible: true } }),
    db.wallpaper.count({ where: { visible: true } }),
    db.foodSpot.count({ where: { visible: true } }),
    db.appItem.count({ where: { visible: true } }),
    Promise.all([db.playlist.count({ where: { visible: true } }), db.song.count({ where: { visible: true } })]).then(([a, b]) => a + b),
    db.caseStudy.count({ where: { visible: true } }),
  ]);
  return { updates, projects, games, watched, thoughts, photos, wallpapers, food, apps, music, caseStudies };
}
