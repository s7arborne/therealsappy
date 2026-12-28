import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { open, seal } from "@/lib/secret-box";
import {
  connectionExpiry, ConnectionEnded, expiresSoon, exchangeCode, parsePlaylist, parsePlaylists, parseProfile, parseTrack, parseTracks,
  refreshTokens, spotifyGet, SpotifyNotFound, trackId, type PlaylistInfo, type Profile, type Track,
} from "@/lib/spotify";

const key = "spotify";

/** Finishes connecting: trades Spotify's code for tokens and stores the lasting one, encrypted. */
export async function storeConnection(code: string): Promise<void> {
  const { refreshToken } = await exchangeCode(code);
  if (!refreshToken) throw new Error("Spotify didn't send a lasting token.");
  const data = { secret: seal(refreshToken, key), secretExpiresAt: connectionExpiry(new Date()), lastError: "", lastErrorAt: null };
  await db.integration.upsert({ where: { key }, create: { key, ...data }, update: data });
}

/** Gets a one-hour access token. The row is locked meanwhile, since a renewed token replaces the old one. */
async function accessToken(): Promise<string> {
  const token = await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT 1 FROM "Integration" WHERE key = ${key} FOR UPDATE`;
    const row = await tx.integration.findUnique({ where: { key }, select: { secret: true } });
    if (!row?.secret) throw new Error("Connect Spotify first.");
    let current: string;
    try { current = open(row.secret, key); }
    catch { throw new Error("The saved Spotify token can't be read with this TOKEN_ENCRYPTION_KEY. Restore the old key, or connect again."); }
    try {
      const fresh = await refreshTokens(current);
      if (fresh.refreshToken && fresh.refreshToken !== current) await tx.integration.update({ where: { key }, data: { secret: seal(fresh.refreshToken, key) } });
      return fresh.accessToken;
    } catch (e) {
      if (!(e instanceof ConnectionEnded)) throw e;
      await tx.integration.update({ where: { key }, data: { secret: "", secretExpiresAt: null } });
      return null; // thrown below, so that this update isn't rolled back
    }
  }, { maxWait: 15_000, timeout: 20_000 });
  if (!token) throw new ConnectionEnded();
  return token;
}

/** Refreshes the profile and chosen playlists. Playlist cover addresses only last about a day. */
export async function syncSpotify(): Promise<{ message: string; changed: boolean }> {
  const token = await accessToken();
  const chosen = await db.playlist.findMany({ where: { spotifyId: { not: null } } });
  const [me, playlists] = await Promise.all([
    spotifyGet(token, "me").then(parseProfile),
    Promise.all(chosen.map(async p => {
      try { return { id: p.id, info: await readPlaylist(token, p.spotifyId!) }; }
      catch (e) { if (e instanceof SpotifyNotFound) return { id: p.id, info: null }; throw e; }
    })),
  ]);

  await db.$transaction([
    db.integration.update({ where: { key }, data: { data: { profile: me } as unknown as Prisma.InputJsonValue } }),
    ...playlists.flatMap(({ id, info }) => (info ? [db.playlist.update({ where: { id }, data: { title: info.title, url: info.url, coverUrl: info.coverUrl } })] : [])),
  ]);
  const missing = playlists.filter(p => !p.info).length;
  return { message: missing ? `Synced, but Spotify can't find ${missing} of your playlists` : "Synced", changed: true };
}

async function readPlaylist(token: string, id: string): Promise<PlaylistInfo | null> {
  return parsePlaylist(await spotifyGet(token, `playlists/${encodeURIComponent(id)}?fields=id,name,public,external_urls,images`));
}

export async function getSpotifyPlaylist(id: string): Promise<PlaylistInfo | null> {
  return readPlaylist(await accessToken(), id);
}

/** The account's playlists, for picking from. */
export async function listPlaylists(): Promise<PlaylistInfo[]> {
  const token = await accessToken();
  const all: PlaylistInfo[] = [];
  for (let offset = 0; offset < 500; offset += 50) {
    const page = await spotifyGet(token, `me/playlists?limit=50&offset=${offset}`);
    all.push(...parsePlaylists(page));
    if (!(page as { next?: string | null }).next) break;
  }
  return all;
}

/** Songs to pick from: the linked song, search results, or the account's own top songs when nothing is asked for. */
export async function findTracks(query: string): Promise<Track[]> {
  const token = await accessToken();
  const id = trackId(query);
  if (id) return [parseTrack(await spotifyGet(token, `tracks/${id}`))].filter(t => !!t);
  if (!query) return parseTracks(await spotifyGet(token, "me/top/tracks?time_range=short_term&limit=10"));
  return parseTracks((await spotifyGet(token, `search?${new URLSearchParams({ q: query, type: "track", limit: "10" })}`) as { tracks?: unknown }).tracks);
}

export async function getTrack(id: string): Promise<Track | null> {
  return parseTrack(await spotifyGet(await accessToken(), `tracks/${encodeURIComponent(id)}`));
}

/** Forgets the account and removes everything that came from it, as Spotify's terms require. */
export async function removeConnection(): Promise<void> {
  await db.$transaction([
    db.integration.deleteMany({ where: { key } }),
    db.topTrack.deleteMany(),
    db.song.deleteMany(),
    db.playlist.deleteMany({ where: { spotifyId: { not: null } } }),
  ]);
}

export interface SpotifyState { connected: boolean; expiresAt: Date | null; account: string; notice: "" | "reconnect" | "expiring"; }

/** What admin shows about the connection. Never includes the token. */
export async function getSpotifyState(): Promise<SpotifyState> {
  const row = await db.integration.findUnique({ where: { key } });
  const connected = !!row?.secret;
  const account = (row?.data as { profile?: Profile } | undefined)?.profile?.name ?? "";
  const expiresAt = connected ? row!.secretExpiresAt : null;
  const notice = !connected ? (account ? "reconnect" : "") : expiresAt && expiresSoon(expiresAt) ? "expiring" : "";
  return { connected, expiresAt, account, notice };
}
