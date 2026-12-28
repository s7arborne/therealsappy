export interface SteamGame { appId: number; name: string; hours: number; lastPlayed: number; recent: boolean; }

export const steamReady = () => !!process.env.STEAM_API_KEY;

/** Who a Steam profile address points to: a custom name or a numeric id. */
export function steamProfile(url: string): { vanity: string } | { id: string } | null {
  const m = url.trim().match(/^https:\/\/(?:www\.)?steamcommunity\.com\/(id|profiles)\/([\w-]+)\/?(?:[?#].*)?$/i);
  if (!m) return null;
  if (m[1].toLowerCase() === "id") return { vanity: m[2] };
  return /^\d{17}$/.test(m[2]) ? { id: m[2] } : null;
}

const PRIVATE = "Steam returned no games. In Steam, open Edit Profile → Privacy Settings and set Game details to Public, then try again.";

/** Steam answers a hidden library with an empty object rather than an error. */
export function parseOwnedGames(json: unknown): SteamGame[] {
  const games = (json as { response?: { games?: unknown } })?.response?.games;
  if (!Array.isArray(games) || !games.length) throw new Error(PRIVATE);
  return (games as { appid?: number; name?: string; playtime_forever?: number; playtime_2weeks?: number; rtime_last_played?: number }[])
    .filter(g => g.appid && g.name)
    .map(g => ({
      appId: g.appid!,
      name: g.name!,
      hours: Math.round((g.playtime_forever ?? 0) / 6) / 10, // minutes, to a tenth of an hour
      lastPlayed: g.rtime_last_played ?? 0,
      recent: (g.playtime_2weeks ?? 0) > 0,
    }))
    .sort((a, b) => Number(b.recent) - Number(a.recent) || b.lastPlayed - a.lastPlayed || b.hours - a.hours);
}

async function steam(path: string, params: Record<string, string>): Promise<unknown> {
  if (!steamReady()) throw new Error("STEAM_API_KEY is not set.");
  // The key travels in the address, so errors here must never include it.
  const res = await fetch(`https://api.steampowered.com/${path}/v1/?${new URLSearchParams({ key: process.env.STEAM_API_KEY!, ...params })}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => { throw new Error("Steam didn't answer."); });
  if (res.status === 401 || res.status === 403) throw new Error("Steam rejected the key. Check STEAM_API_KEY.");
  if (!res.ok) throw new Error(`Steam answered ${res.status}.`);
  return res.json();
}

export async function fetchSteamGames(profileUrl: string): Promise<SteamGame[]> {
  const profile = steamProfile(profileUrl);
  if (!profile) throw new Error("Your Steam link should look like https://steamcommunity.com/id/yourname/.");
  let steamid = "id" in profile ? profile.id : "";
  if ("vanity" in profile) {
    const found = await steam("ISteamUser/ResolveVanityURL", { vanityurl: profile.vanity }) as { response?: { success?: number; steamid?: string } };
    if (found.response?.success !== 1 || !found.response.steamid) throw new Error(`Steam has no profile called "${profile.vanity}".`);
    steamid = found.response.steamid;
  }
  return parseOwnedGames(await steam("IPlayerService/GetOwnedGames", { steamid, include_appinfo: "true", include_played_free_games: "true" }));
}

/** Steam's portrait cover, when the game has one at the usual address. */
export async function steamCover(appId: number): Promise<string> {
  const url = `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_600x900_2x.jpg`;
  const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(5000) }).catch(() => null);
  return res?.ok ? url : "";
}
