"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import { connectSpotify, disconnectSpotify } from "@/lib/actions/spotify";
import type { SpotifyState } from "@/lib/sync/spotify";

/** The part of the Spotify card that connects, reconnects and disconnects the account. */
export function SpotifyConnection({ spotify }: { spotify: SpotifyState }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [includePrivate, setIncludePrivate] = useState(false);
  const again = spotify.connected || spotify.notice === "reconnect";

  const connect = async () => {
    setBusy(true);
    try {
      const r = await connectSpotify(includePrivate);
      if ("url" in r) { window.location.assign(r.url); return; }
      toast.error(r.error);
    } catch { toast.error("Couldn't start connecting."); }
    setBusy(false);
  };

  const disconnect = async () => {
    if (!window.confirm("Disconnect Spotify? This removes your profile, and the songs and playlists picked from Spotify, from the site. Playlists added by hand stay.")) return;
    setBusy(true);
    try { await disconnectSpotify(); toast.success("Disconnected"); router.refresh(); }
    catch { toast.error("Couldn't disconnect."); }
    finally { setBusy(false); }
  };

  return (
    <div className="spotify-connection">
      {spotify.connected && (
        <p className="admin-note" suppressHydrationWarning>
          Connected{spotify.account && ` as ${spotify.account}`}{spotify.expiresAt && ` until ${format(spotify.expiresAt, "MMM d, yyyy")}`}. Spotify asks for a new approval every six months.
        </p>
      )}
      <label className="admin-note">
        <input type="checkbox" className="admin-check" checked={includePrivate} onChange={e => setIncludePrivate(e.target.checked)} />
        Also let me pick from my private playlists
      </label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button type="button" className="admin-btn-primary" disabled={busy} onClick={connect}>{again ? "Reconnect Spotify" : "Connect Spotify"}</button>
        {again && <button type="button" className="admin-btn-plain" disabled={busy} onClick={disconnect}>Disconnect</button>}
      </div>
    </div>
  );
}
