"use server";
import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isAllowedImage } from "@/lib/image-hosts";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";
import { authorizeUrl, playlistUrl, redirectUri, spotifyReady, type PlaylistInfo, type Track } from "@/lib/spotify";
import { MAX_PLAYLISTS, MAX_SONGS } from "@/lib/music";
import { STATE_COOKIE, STATE_PATH } from "@/lib/spotify-state";
import { findTracks, getSpotifyPlaylist, getTrack, listPlaylists, removeConnection } from "@/lib/sync/spotify";

type Result = { error?: string };

const FULL = "That's the most the page can hold. Remove one first.";
const Id = z.string().min(1);
const SpotifyId = z.string().regex(/^[A-Za-z0-9]{10,40}$/);
const problem = (e: unknown, fallback: string) => ({ error: e instanceof Error && e.message.length < 200 ? e.message : fallback });

/** Returns the Spotify page where the connection is approved. */
export async function connectSpotify(includePrivate: boolean): Promise<{ url: string } | { error: string }> {
  await requireAdmin();
  if (!spotifyReady()) return { error: "Spotify isn't set up yet." };
  const back = new URL(redirectUri());
  // Coming back to another address would lose the admin sign-in, so that has to match first.
  if ((await headers()).get("host") !== back.host) return { error: `Open admin at ${back.origin} to connect.` };

  const state = randomBytes(32).toString("base64url");
  (await cookies()).set(STATE_COOKIE, state, { httpOnly: true, secure: back.protocol === "https:", sameSite: "lax", path: STATE_PATH, maxAge: 600 });
  return { url: authorizeUrl(state, z.boolean().parse(includePrivate)) };
}

export async function disconnectSpotify() {
  await requireAdmin();
  await removeConnection();
  revalidateSite();
}

export async function listSpotifyPlaylists(): Promise<{ playlists: PlaylistInfo[] } | { error: string }> {
  await requireAdmin();
  try { return { playlists: await listPlaylists() }; }
  catch (e) { return problem(e, "Spotify couldn't be reached."); }
}

async function add(data: { title: string; url: string; coverUrl: string; spotifyId?: string }): Promise<Result> {
  const all = await db.playlist.findMany();
  if (all.length >= MAX_PLAYLISTS) return { error: FULL };
  if (all.some(p => p.url === data.url)) return { error: "That playlist is already here." };
  await db.playlist.create({ data: { ...data, visible: true, order: Math.max(-1, ...all.map(p => p.order)) + 1 } });
  revalidateSite();
  return {};
}

export async function addSpotifyPlaylist(spotifyId: string): Promise<Result> {
  await requireAdmin();
  const id = SpotifyId.parse(spotifyId);
  if (await db.playlist.count() >= MAX_PLAYLISTS) return { error: FULL };
  let info: PlaylistInfo | null;
  try { info = await getSpotifyPlaylist(id); }
  catch (e) { return problem(e, "Spotify couldn't be reached."); }
  if (!info) return { error: "Spotify can't find that playlist." };
  return add({ spotifyId: id, title: info.title, url: info.url, coverUrl: info.coverUrl });
}

const ByHand = z.object({ title: z.string().trim().min(1).max(200), url: z.string(), coverUrl: z.string() });

export async function savePlaylist(id: string | null, input: z.infer<typeof ByHand>): Promise<Result> {
  await requireAdmin();
  const parsed = ByHand.safeParse(input);
  if (!parsed.success) return { error: "Give the playlist a title." };
  const { title, coverUrl } = parsed.data;
  const url = playlistUrl(parsed.data.url);
  if (!url) return { error: "Paste a playlist link, like https://open.spotify.com/playlist/…" };
  if (coverUrl && !isAllowedImage(coverUrl)) return { error: "Upload the cover again." };
  if (!id) return add({ title, url, coverUrl });

  const before = await db.playlist.findUniqueOrThrow({ where: { id } });
  if (before.spotifyId) return { error: "This playlist comes from Spotify. Change it there." };
  if (await db.playlist.count({ where: { url, id: { not: id } } })) return { error: "That playlist is already here." };
  await db.playlist.update({ where: { id }, data: { title, url, coverUrl } });
  await releaseImages(before.coverUrl);
  revalidateSite();
  return {};
}

export async function deletePlaylist(id: string) {
  await requireAdmin();
  const removed = await db.playlist.delete({ where: { id: Id.parse(id) } });
  await releaseImages(removed.coverUrl);
  revalidateSite();
}

export async function togglePlaylistVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.playlist.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

export async function reorderPlaylists(ids: string[]) {
  await requireAdmin();
  await db.$transaction(z.array(Id).parse(ids).map((id, order) => db.playlist.update({ where: { id }, data: { order } })));
  revalidateSite();
}

// ---------- Songs ----------

/** Finds songs by name or link. An empty search returns the account's own top songs. */
export async function findSongs(query: string): Promise<{ songs: Track[] } | { error: string }> {
  await requireAdmin();
  const q = z.string().trim().max(250).safeParse(query);
  if (!q.success) return { error: "That search is too long." };
  try { return { songs: await findTracks(q.data) }; }
  catch (e) { return problem(e, "Spotify couldn't be reached."); }
}

export async function addSong(spotifyId: string): Promise<Result> {
  await requireAdmin();
  const id = SpotifyId.parse(spotifyId);
  const all = await db.song.findMany({ select: { spotifyId: true, order: true } });
  if (all.length >= MAX_SONGS) return { error: FULL };
  if (all.some(s => s.spotifyId === id)) return { error: "That song is already here." };
  let track: Track | null;
  try { track = await getTrack(id); }
  catch (e) { return problem(e, "Spotify couldn't be reached."); }
  if (!track) return { error: "Spotify can't find that song." };
  // Spotify can answer with another copy of the same song, so the one asked for is what gets saved.
  await db.song.create({ data: { ...track, spotifyId: id, url: `https://open.spotify.com/track/${id}`, order: Math.max(-1, ...all.map(s => s.order)) + 1 } });
  revalidateSite();
  return {};
}

export async function deleteSong(id: string) {
  await requireAdmin();
  await db.song.delete({ where: { id: Id.parse(id) } });
  revalidateSite();
}

export async function toggleSongVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.song.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

export async function reorderSongs(ids: string[]) {
  await requireAdmin();
  await db.$transaction(z.array(Id).max(MAX_SONGS).parse(ids).map((id, order) => db.song.update({ where: { id }, data: { order } })));
  revalidateSite();
}
