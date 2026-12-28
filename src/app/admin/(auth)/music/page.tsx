export const dynamic = "force-dynamic";
import { ADMIN_PATH, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSpotifyState } from "@/lib/sync/spotify";
import { MusicClient } from "./MusicClient";

export default async function MusicPage() {
  await requireAdmin();
  const [songs, playlists, spotify] = await Promise.all([db.song.findMany({ orderBy: { order: "asc" } }), db.playlist.findMany({ orderBy: { order: "asc" } }), getSpotifyState()]);
  return <MusicClient songs={songs} playlists={playlists} spotify={spotify} integrations={`/${ADMIN_PATH}/integrations`} />;
}
