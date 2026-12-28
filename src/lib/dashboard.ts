import { getCounts, getSiteSettings, getWatched } from "@/lib/content";
import { db } from "@/lib/db";
import { isReady, type IntegrationKey } from "@/lib/integrations";

const SERVICES: { key: IntegrationKey; name: string }[] = [
  { key: "letterboxd", name: "Letterboxd" }, { key: "spotify", name: "Spotify" }, { key: "steam", name: "Steam" }, { key: "igdb", name: "IGDB" },
];

export interface Service { name: string; state: "ok" | "off" | "problem"; note: string; lastSyncAt: Date | null; }

/** Everything the admin's front page shows, hidden items included. */
export async function getDashboard() {
  const [settings, live, films, games, songs, playlists, rows, ...totals] = await Promise.all([
    getSiteSettings(),
    getCounts(),
    getWatched(12),
    db.game.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, title: true, coverUrl: true } }),
    db.song.findMany({ orderBy: { order: "asc" }, take: 4, select: { id: true, artUrl: true } }),
    db.playlist.findMany({ orderBy: { order: "asc" }, take: 4, select: { id: true, coverUrl: true } }),
    // Never select `secret`'s value for display; here it only tells whether Spotify is connected.
    db.integration.findMany({ select: { key: true, secret: true, lastSyncAt: true, lastError: true } }),
    db.update.count(), db.project.count(), db.game.count(), db.watched.count(), db.thought.count(), db.photo.count(), db.wallpaper.count(),
    db.foodSpot.count(), db.appItem.count(), Promise.all([db.playlist.count(), db.song.count()]).then(([a, b]) => a + b), db.caseStudy.count(),
  ]);
  const [updates, projects, gameTotal, watched, thoughts, photos, wallpapers, food, apps, music, caseStudies] = totals;

  const services = SERVICES.map(({ key, name }): Service => {
    const row = rows.find(r => r.key === key);
    const lastSyncAt = row?.lastSyncAt ?? null;
    if (!isReady(key)) return { name, state: "off", note: "Not set up", lastSyncAt: null };
    if (key === "letterboxd" && !settings?.letterboxdEnabled) return { name, state: "off", note: "Turned off", lastSyncAt: null };
    if (key === "spotify" && !row?.secret) return { name, state: "off", note: "Not connected", lastSyncAt: null };
    if (row?.lastError) return { name, state: "problem", note: "Last sync failed", lastSyncAt };
    return { name, state: "ok", note: lastSyncAt ? "" : "Ready", lastSyncAt };
  });

  return {
    name: settings?.logoText || "",
    live, totals: { updates, projects, games: gameTotal, watched, thoughts, photos, wallpapers, food, apps, music, caseStudies },
    // A rewatched film would otherwise show the same poster twice.
    posters: [...new Map(films.filter(f => f.posterUrl).map(f => [f.posterUrl, { id: f.id, src: f.posterUrl }])).values()].slice(0, 6),
    covers: games.filter(g => g.coverUrl).map(g => ({ id: g.id, src: g.coverUrl })),
    art: [...songs.map(s => ({ id: s.id, src: s.artUrl })), ...playlists.map(p => ({ id: p.id, src: p.coverUrl }))].filter(a => a.src).slice(0, 4),
    services,
  };
}
