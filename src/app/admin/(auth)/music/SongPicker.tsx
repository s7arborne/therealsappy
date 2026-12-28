"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/admin/FormField";
import { useShowMore } from "@/components/admin/ShowMore";
import { RemoteArt } from "@/components/public/RemoteArt";
import { addSong, findSongs } from "@/lib/actions/spotify";
import type { Track } from "@/lib/spotify";

/** Adds songs one after another, starting from the account's own top songs. */
export function SongPicker({ taken, onAdded }: { taken: string[]; onAdded: () => void }) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ query: string; songs: Track[]; error: string } | null>(null);
  const [adding, setAdding] = useState("");
  const [added, setAdded] = useState<string[]>([]);
  const q = query.trim();

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      findSongs(q)
        .then(r => { if (current) setFound("error" in r ? { query: q, songs: [], error: r.error } : { query: q, songs: r.songs, error: "" }); })
        .catch(() => { if (current) setFound({ query: q, songs: [], error: "Spotify couldn't be reached." }); });
    }, q ? 400 : 0); // waits for a pause in typing
    return () => { current = false; clearTimeout(timer); };
  }, [q]);

  const add = async (song: Track) => {
    setAdding(song.spotifyId);
    try {
      const r = await addSong(song.spotifyId);
      if (r.error) { toast.error(r.error); return; }
      setAdded(a => [...a, song.spotifyId]);
      toast.success(`Added ${song.title}`); onAdded();
    } catch { toast.error("Failed to add"); }
    finally { setAdding(""); }
  };

  const loading = found?.query !== q;
  const [shown, more] = useShowMore(found?.songs ?? [], 10);
  return (
    <div onInput={e => e.stopPropagation() /* searching isn't an unsaved change */}>
      <Input type="search" aria-label="Search songs" placeholder="Search, or paste a Spotify song link" value={query} onChange={e => setQuery(e.target.value)} />
      <p className="admin-note" role="status" style={{ marginTop: 12 }}>
        {loading ? "Looking…" : found.error || (found.songs.length ? (q ? "Results" : "Your top songs lately") : "No songs found.")}
      </p>
      <ul className="admin-choices">
        {shown.map(s => {
          const has = taken.includes(s.spotifyId) || added.includes(s.spotifyId);
          return (
            <li key={s.spotifyId}>
              <button type="button" disabled={!!adding || has} onClick={() => add(s)}>
                <span className="admin-thumb square admin-art"><RemoteArt src={s.artUrl} /></span>
                <span className="grow">{s.title}<br /><small>{s.artist}</small></span>
                <small>{has ? "Added" : adding === s.spotifyId ? "Adding…" : ""}</small>
              </button>
            </li>
          );
        })}
      </ul>
      {more}
    </div>
  );
}
