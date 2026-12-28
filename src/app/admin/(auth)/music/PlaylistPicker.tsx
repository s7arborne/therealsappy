"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/admin/FormField";
import { useShowMore } from "@/components/admin/ShowMore";
import { RemoteArt } from "@/components/public/RemoteArt";
import { addSpotifyPlaylist, listSpotifyPlaylists } from "@/lib/actions/spotify";
import type { PlaylistInfo } from "@/lib/spotify";

export function PlaylistPicker({ taken, onSaved }: { taken: string[]; onSaved: () => void }) {
  const [playlists, setPlaylists] = useState<PlaylistInfo[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);

  const q = query.trim().toLowerCase();
  const matches = (playlists ?? []).filter(p => p.title.toLowerCase().includes(q));
  const [shown, more] = useShowMore(matches, 10);

  useEffect(() => {
    let current = true;
    listSpotifyPlaylists()
      .then(r => { if (!current) return; if ("error" in r) setError(r.error); else setPlaylists(r.playlists); })
      .catch(() => { if (current) setError("Spotify couldn't be reached."); });
    return () => { current = false; };
  }, []);

  const add = async (id: string) => {
    setBusy(true);
    try {
      const r = await addSpotifyPlaylist(id);
      if (r.error) { toast.error(r.error); return; }
      toast.success("Added"); onSaved();
    } catch { toast.error("Failed to add"); }
    finally { setBusy(false); }
  };

  if (error) return <p className="admin-note" role="alert">{error}</p>;
  if (!playlists) return <p className="admin-note" role="status">Loading your playlists…</p>;
  if (!playlists.length) return <p className="admin-note">Spotify returned no playlists. Private ones only show if you allowed them when connecting.</p>;

  return (
    <div onInput={e => e.stopPropagation() /* searching isn't an unsaved change */}>
      <Input aria-label="Search your playlists" placeholder="Search…" value={query} onChange={e => setQuery(e.target.value)} />
      <ul className="admin-choices">
        {shown.map(p => {
          const added = taken.includes(p.spotifyId);
          return (
            <li key={p.spotifyId}>
              <button type="button" disabled={busy || added} onClick={() => add(p.spotifyId)}>
                <span className="admin-thumb square admin-art"><RemoteArt src={p.coverUrl} /></span>
                <span className="grow">{p.title}</span>
                <small>{added ? "Added" : p.isPrivate ? "Private" : ""}</small>
              </button>
            </li>
          );
        })}
      </ul>
      {more}
      {!shown.length && <p className="admin-note">No matches.</p>}
      <p className="admin-note">Adding a private playlist shows its name, cover and link on your public page.</p>
    </div>
  );
}
