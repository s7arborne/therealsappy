export interface GameMatch { igdbId: number; title: string; year: string; genre: string; platform: string; coverUrl: string; }

export const igdbReady = () => !!process.env.IGDB_CLIENT_ID && !!process.env.IGDB_CLIENT_SECRET;

let token: { value: string; expires: number } | null = null;

async function getToken(): Promise<string> {
  if (!igdbReady()) throw new Error("IGDB_CLIENT_ID and IGDB_CLIENT_SECRET are not both set.");
  if (token && token.expires > Date.now()) return token.value;
  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.IGDB_CLIENT_ID!, client_secret: process.env.IGDB_CLIENT_SECRET!, grant_type: "client_credentials",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  }).catch(() => { throw new Error("Twitch didn't answer."); });
  if (!res.ok) throw new Error("Twitch rejected the IGDB keys. Check IGDB_CLIENT_ID and IGDB_CLIENT_SECRET.");
  const data = await res.json() as { access_token: string; expires_in: number };
  token = { value: data.access_token, expires: Date.now() + (data.expires_in - 300) * 1000 };
  return token.value;
}

/** Turns one IGDB game into form values. */
export function parseIgdbGame(game: unknown): GameMatch | null {
  const g = (game ?? {}) as {
    id?: number; name?: string; first_release_date?: number; cover?: { image_id?: string };
    genres?: { name?: string }[]; platforms?: { name?: string; abbreviation?: string }[];
  };
  if (!g.id || !g.name) return null;
  const image = g.cover?.image_id;
  return {
    igdbId: g.id,
    title: g.name,
    year: g.first_release_date ? String(new Date(g.first_release_date * 1000).getUTCFullYear()) : "",
    genre: (g.genres ?? []).flatMap(x => x.name ?? []).slice(0, 3).join(", "),
    platform: (g.platforms ?? []).flatMap(x => (x.name === "PC (Microsoft Windows)" ? "PC" : x.abbreviation ?? x.name ?? [])).join(", "),
    coverUrl: image && /^\w+$/.test(image) ? `https://images.igdb.com/igdb/image/upload/t_cover_big_2x/${image}.jpg` : "",
  };
}

export async function searchIgdb(query: string): Promise<GameMatch[]> {
  const auth = await getToken();
  const search = query.replace(/["\\;]/g, " ").trim();
  const res = await fetch("https://api.igdb.com/v4/games", {
    method: "POST",
    headers: { "Client-ID": process.env.IGDB_CLIENT_ID!, Authorization: `Bearer ${auth}`, Accept: "application/json" },
    body: `search "${search}"; fields name,first_release_date,cover.image_id,genres.name,platforms.name,platforms.abbreviation; where version_parent = null; limit 10;`,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  }).catch(() => { throw new Error("IGDB didn't answer."); });
  if (res.status === 401) token = null;
  if (!res.ok) throw new Error(`IGDB answered ${res.status}. Try again in a moment.`);
  const data: unknown = await res.json();
  return (Array.isArray(data) ? data : []).flatMap(g => parseIgdbGame(g) ?? []);
}
