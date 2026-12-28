"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Playlist, Song } from "@prisma/client";
import { toast } from "sonner";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { SpotifyNotice } from "@/components/admin/SpotifyNotice";
import { RemoteArt } from "@/components/public/RemoteArt";
import { deletePlaylist, deleteSong, reorderPlaylists, reorderSongs, togglePlaylistVisible, toggleSongVisible } from "@/lib/actions/spotify";
import { MAX_PLAYLISTS, MAX_SONGS } from "@/lib/music";
import type { SpotifyState } from "@/lib/sync/spotify";
import { PlaylistForm } from "./PlaylistForm";
import { PlaylistPicker } from "./PlaylistPicker";
import { SongPicker } from "./SongPicker";

const bar = { display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14 } as const;
const h2 = { fontSize: 18, fontWeight: 600 };

export function MusicClient({ songs, playlists, spotify, integrations }: { songs: Song[]; playlists: Playlist[]; spotify: SpotifyState; integrations: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<Playlist | "new" | "pick" | "song" | null>(null);
  const close = () => setOpen(null);
  const done = () => { close(); router.refresh(); };
  const full = playlists.length >= MAX_PLAYLISTS;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 14 }}>Music</h1>
      <SpotifyNotice spotify={spotify} integrations={integrations} />
      <p className="admin-note" style={{ marginBottom: 32 }}>
        What you pick here is what visitors see and can play. The mini player starts with the first song.
      </p>

      <section style={{ marginBottom: 48 }}>
        <div style={bar}>
          <h2 style={h2}>Songs</h2>
          {spotify.connected && <button type="button" className="admin-btn-primary" disabled={songs.length >= MAX_SONGS} onClick={() => setOpen("song")}>+ Add Songs</button>}
        </div>
        {!spotify.connected && <p className="admin-note" style={{ marginBottom: 14 }}>Connect Spotify under <a href={integrations} style={{ color: "var(--accent)" }}>Integrations</a> to add songs.</p>}
        {songs.length >= MAX_SONGS && <p className="admin-note" style={{ marginBottom: 14 }}>That&apos;s all {MAX_SONGS} songs. Remove one to add another.</p>}
        <AdminTable data={songs}
          columns={[
            { key: "artUrl", header: "", render: s => <span className="admin-thumb square admin-art"><RemoteArt src={s.artUrl} /></span> },
            { key: "title", header: "Song", render: s => <span style={{ fontWeight: 600 }}>{s.title}</span> },
            { key: "artist", header: "Artist", wide: true },
          ]}
          searchKeys={["title", "artist"]}
          onDelete={async id => { await deleteSong(id); router.refresh(); }}
          onToggleVisible={async (id, v) => { await toggleSongVisible(id, v); router.refresh(); }}
          onReorder={async ids => { await reorderSongs(ids); router.refresh(); }} />
      </section>

      <div style={bar}>
        <h2 style={h2}>Playlists</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {spotify.connected && <button type="button" className="admin-btn-primary" disabled={full} onClick={() => setOpen("pick")}>Choose from Spotify</button>}
          <button type="button" className="admin-btn-primary" disabled={full} onClick={() => setOpen("new")}>+ Add by hand</button>
        </div>
      </div>
      {full && <p className="admin-note" style={{ marginBottom: 14 }}>That&apos;s all {MAX_PLAYLISTS} playlists. Remove one to add another.</p>}
      <AdminTable data={playlists}
        columns={[
          { key: "coverUrl", header: "", render: p => <span className="admin-thumb square admin-art"><RemoteArt src={p.coverUrl} /></span> },
          { key: "title", header: "Playlist", render: p => <span style={{ fontWeight: 600 }}>{p.title}</span> },
          { key: "spotifyId", header: "Source", wide: true, render: p => (p.spotifyId ? "Spotify" : "Added by hand") },
        ]}
        searchKeys={["title"]}
        onEdit={p => (p.spotifyId ? toast("This one comes from Spotify. Change its name or cover there, then sync.") : setOpen(p))}
        onDelete={async id => { await deletePlaylist(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await togglePlaylistVisible(id, v); router.refresh(); }}
        onReorder={async ids => { await reorderPlaylists(ids); router.refresh(); }} />

      <AdminDialog title={open === "song" ? "Add Songs" : open === "pick" ? "Your Playlists" : open === "new" ? "New Playlist" : "Edit Playlist"} open={!!open} onClose={close}>
        {open === "song" ? <SongPicker taken={songs.map(s => s.spotifyId)} onAdded={() => router.refresh()} />
          : open === "pick" ? <PlaylistPicker taken={playlists.flatMap(p => p.spotifyId ?? [])} onSaved={done} />
          : open && <PlaylistForm playlist={open === "new" ? null : open} onSaved={done} />}
      </AdminDialog>
    </div>
  );
}
