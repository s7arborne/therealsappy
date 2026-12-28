"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Playlist } from "@prisma/client";
import { toast } from "sonner";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { SpotifyNotice } from "@/components/admin/SpotifyNotice";
import { RemoteArt } from "@/components/public/RemoteArt";
import { deletePlaylist, reorderPlaylists, togglePlaylistVisible } from "@/lib/actions/spotify";
import type { SpotifyState } from "@/lib/sync/spotify";
import { PlaylistForm } from "./PlaylistForm";
import { PlaylistPicker } from "./PlaylistPicker";

const MAX = 4;

export function MusicClient({ playlists, spotify, integrations }: { playlists: Playlist[]; spotify: SpotifyState; integrations: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<Playlist | "new" | "pick" | null>(null);
  const close = () => setOpen(null);
  const done = () => { close(); router.refresh(); };
  const full = playlists.length >= MAX;

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Music</h1>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {spotify.connected && <button type="button" className="admin-btn-primary" disabled={full} onClick={() => setOpen("pick")}>Choose from Spotify</button>}
          <button type="button" className="admin-btn-primary" disabled={full} onClick={() => setOpen("new")}>+ Add by hand</button>
        </div>
      </div>
      <SpotifyNotice spotify={spotify} integrations={integrations} />
      <p className="admin-note" style={{ marginBottom: 18 }}>
        {full ? "That's all four playlists. Remove one to add another." : "Pick up to four playlists."}
        {" "}Your top songs come from Spotify by themselves once it is connected.
      </p>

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

      <AdminDialog title={open === "pick" ? "Your Playlists" : open === "new" ? "New Playlist" : "Edit Playlist"} open={!!open} onClose={close}>
        {open === "pick" ? <PlaylistPicker taken={playlists.flatMap(p => p.spotifyId ?? [])} onSaved={done} />
          : open && <PlaylistForm playlist={open === "new" ? null : open} onSaved={done} />}
      </AdminDialog>
    </div>
  );
}
