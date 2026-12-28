import { secretBoxReady } from "./secret-box";

const DAY = 24 * 60 * 60 * 1000;

export const spotifyReady = () => !!process.env.SPOTIFY_CLIENT_ID && !!process.env.SPOTIFY_CLIENT_SECRET && secretBoxReady();

// ---------- Connecting ----------

/** Where Spotify sends the browser back. It must be registered exactly like this, and "localhost" isn't accepted. */
export function redirectUri(site = process.env.SITE_URL ?? "http://localhost:3000"): string {
  const url = new URL("/api/admin/spotify/callback", site);
  if (url.hostname === "localhost") url.hostname = "127.0.0.1";
  return url.href;
}

export function authorizeUrl(state: string, includePrivate: boolean): string {
  return `https://accounts.spotify.com/authorize?${new URLSearchParams({
    client_id: process.env.SPOTIFY_CLIENT_ID!,
    response_type: "code",
    redirect_uri: redirectUri(),
    scope: ["user-top-read", ...(includePrivate ? ["playlist-read-private"] : [])].join(" "),
    state,
  })}`;
}

/** A connection lasts 180 days from the moment it's approved. Refreshing doesn't extend it. */
export const connectionExpiry = (approvedAt: Date) => new Date(approvedAt.getTime() + 180 * DAY);

export const expiresSoon = (expiresAt: Date, now = new Date()) => expiresAt.getTime() - now.getTime() <= 14 * DAY;

/** The stored token no longer works and never will, so it should be thrown away. */
export class ConnectionEnded extends Error {
  constructor() { super("The connection to Spotify has ended. Connect it again."); }
}

/** Only `invalid_grant` means the token is dead. Anything else may pass, so the token is kept. */
export function tokenError(status: number, body: unknown): Error {
  const code = (body as { error?: unknown } | null)?.error;
  if (code === "invalid_grant") return new ConnectionEnded();
  if (code === "invalid_client") return new Error("Spotify rejected the app's keys. Check SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET.");
  return new Error(`Spotify couldn't renew the connection (${status}). It will be tried again.`);
}

export interface Tokens { accessToken: string; refreshToken?: string; }

async function requestTokens(params: Record<string, string>): Promise<Tokens> {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString("base64")}` },
    body: new URLSearchParams(params),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => { throw new Error("Spotify didn't answer."); });
  const body = await res.json().catch(() => null) as { access_token?: string; refresh_token?: string } | null;
  if (!res.ok || !body?.access_token) throw tokenError(res.status, body);
  return { accessToken: body.access_token, refreshToken: body.refresh_token };
}

export const exchangeCode = (code: string) => requestTokens({ grant_type: "authorization_code", code, redirect_uri: redirectUri() });
/** Spotify sometimes sends a new refresh token too. Then the old one stops working. */
export const refreshTokens = (refreshToken: string) => requestTokens({ grant_type: "refresh_token", refresh_token: refreshToken });

// ---------- Reading ----------

export class SpotifyNotFound extends Error {}

export async function spotifyGet(accessToken: string, path: string): Promise<unknown> {
  const res = await fetch(`https://api.spotify.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch(() => { throw new Error("Spotify didn't answer."); });
  if (res.status === 404) throw new SpotifyNotFound("Spotify can't find that.");
  if (res.status === 429) throw new Error("Spotify's request limit was reached. It will be tried again later.");
  if (res.status === 403) throw new Error("Spotify refused. The app's owner needs Spotify Premium, and this may need the private playlists permission.");
  if (!res.ok) throw new Error(`Spotify answered ${res.status}.`);
  return res.json();
}

export interface Profile { id: string; name: string; url: string; imageUrl: string; }
export interface Track { spotifyId: string; title: string; artist: string; url: string; artUrl: string; }
export interface PlaylistInfo { spotifyId: string; title: string; url: string; coverUrl: string; isPrivate: boolean; }

interface Item { id?: string; name?: string; display_name?: string; public?: boolean | null; external_urls?: { spotify?: string }; images?: Image[] | null; album?: { images?: Image[] }; artists?: { name?: string }[]; }
interface Image { url?: string; width?: number | null; }

const items = (json: unknown) => ((json as { items?: (Item | null)[] } | null)?.items ?? []).filter((i): i is Item => !!i);

function link(item: Item): string {
  const url = item.external_urls?.spotify ?? "";
  return url.startsWith("https://open.spotify.com/") ? url : "";
}

/** The smallest picture at least `min` pixels wide, if it's on Spotify's own servers. */
function picture(images: Image[] | null | undefined, min: number): string {
  const usable = (images ?? []).filter(i => {
    try { const u = new URL(i.url ?? ""); return u.protocol === "https:" && /\.(scdn\.co|spotifycdn\.com)$/.test(u.hostname); } catch { return false; }
  }).sort((a, b) => (a.width ?? 640) - (b.width ?? 640));
  return (usable.find(i => (i.width ?? 640) >= min) ?? usable.at(-1))?.url ?? "";
}

export function parseProfile(json: unknown): Profile {
  const p = json as Item;
  return { id: p.id ?? "", name: p.display_name || p.id || "", url: link(p), imageUrl: picture(p.images, 150) };
}

export function parseTrack(json: unknown): Track | null {
  const t = (json ?? {}) as Item;
  if (!t.id || !t.name || !link(t)) return null;
  return {
    spotifyId: t.id, title: t.name, artist: (t.artists ?? []).flatMap(a => a.name ?? []).join(", "),
    url: link(t), artUrl: picture(t.album?.images, 300),
  };
}

/** Spotify can list the same thing twice in one answer. */
const once = <T extends { spotifyId: string }>(list: T[]) => [...new Map(list.map(i => [i.spotifyId, i])).values()];

export const parseTracks = (json: unknown) => once(items(json).flatMap(t => parseTrack(t) ?? []));

export function parsePlaylist(json: unknown): PlaylistInfo | null {
  const p = (json ?? {}) as Item;
  if (!p.id || !p.name || !link(p)) return null;
  return { spotifyId: p.id, title: p.name, url: link(p), coverUrl: picture(p.images, 300), isPrivate: p.public === false };
}

export const parsePlaylists = (json: unknown) => once(items(json).flatMap(p => parsePlaylist(p) ?? []));

function linkId(value: string, kind: "playlist" | "track"): string | null {
  return value.trim().match(new RegExp(`^https://open\\.spotify\\.com/(?:intl-[a-z-]+/)?${kind}/([A-Za-z0-9]{10,40})/?(?:[?#].*)?$`))?.[1] ?? null;
}

/** The plain address of a playlist link, without tracking parts, or null for anything else. */
export function playlistUrl(value: string): string | null {
  const id = linkId(value, "playlist");
  return id && `https://open.spotify.com/playlist/${id}`;
}

/** The song a Spotify link points to, or null for anything else. */
export const trackId = (value: string) => linkId(value, "track");
