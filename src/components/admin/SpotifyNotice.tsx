import Link from "next/link";
import { format } from "date-fns";
import type { SpotifyState } from "@/lib/sync/spotify";

/** Asks to connect Spotify again, from two weeks before the connection runs out. */
export function SpotifyNotice({ spotify, integrations }: { spotify: SpotifyState; integrations: string }) {
  if (!spotify.notice) return null;
  return (
    <p className="admin-alert" role="status">
      <span suppressHydrationWarning>
        {spotify.notice === "expiring" && spotify.expiresAt
          ? `Your Spotify connection ends on ${format(spotify.expiresAt, "MMM d, yyyy")}.`
          : "Spotify is no longer connected. Visitors still see the last saved music."}
      </span>{" "}
      <Link href={integrations}>Reconnect</Link>
    </p>
  );
}
