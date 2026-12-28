import { db } from "@/lib/db";
import { fetchSteamGames, type SteamGame } from "@/lib/steam";

/** The library behind the Steam link in Settings. */
export async function getSteamLibrary(): Promise<SteamGame[]> {
  const social = await db.social.findFirst({ where: { platform: "steam" } });
  if (!social) throw new Error("Add your Steam link under Settings → Social Links.");
  return fetchSteamGames(social.url);
}

/** Refreshes hours on games already added from Steam, except where they were set by hand. */
export async function syncSteam(): Promise<{ message: string; changed: boolean }> {
  const library = new Map((await getSteamLibrary()).map(g => [g.appId, g]));
  const games = await db.game.findMany({ where: { steamAppId: { not: null }, hoursOverridden: false } });
  let updated = 0;
  for (const game of games) {
    const hours = library.get(game.steamAppId!)?.hours;
    if (hours === undefined || hours === game.hours) continue;
    await db.game.update({ where: { id: game.id }, data: { hours } });
    updated++;
  }
  return { message: updated ? `Hours updated on ${updated} ${updated === 1 ? "game" : "games"}` : `Connected, ${library.size} games found`, changed: updated > 0 };
}
