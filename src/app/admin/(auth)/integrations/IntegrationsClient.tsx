"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import { syncNow } from "@/lib/actions/integrations";
import type { IntegrationKey } from "@/lib/integrations";

export interface ServiceState { key: IntegrationKey; ready: boolean; lastSyncAt: Date | null; lastError: string; lastErrorAt: Date | null; }

const INFO: Record<IntegrationKey, { name: string; does: string; button: string; setup?: { vars: string; href: string } }> = {
  letterboxd: { name: "Letterboxd", does: "Saves new films and reviews from your public feed.", button: "Sync now" },
  steam: {
    name: "Steam", does: "Lists your games to add, and keeps their hours up to date.", button: "Sync now",
    setup: { vars: "STEAM_API_KEY", href: "https://steamcommunity.com/dev/apikey" },
  },
  tmdb: {
    name: "TMDB", does: "Film search for your Top 4.", button: "Sync now",
    setup: { vars: "TMDB_READ_TOKEN", href: "https://www.themoviedb.org/settings/api" },
  },
  igdb: {
    name: "IGDB", does: "Game search that fills in the cover, genre and platforms.", button: "Check now",
    setup: { vars: "IGDB_CLIENT_ID and IGDB_CLIENT_SECRET", href: "https://dev.twitch.tv/console/apps" },
  },
};

const when = (d: Date) => format(d, "MMM d, yyyy, HH:mm");

export function IntegrationsClient({ services, scheduled, letterboxdOn }: { services: ServiceState[]; scheduled: boolean; letterboxdOn: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<IntegrationKey | null>(null);

  const sync = async (key: IntegrationKey) => {
    setBusy(key);
    try {
      const r = await syncNow(key);
      if (r.ok) toast.success(r.message); else toast.error(r.message);
      router.refresh();
    } catch { toast.error("The sync failed."); }
    finally { setBusy(null); }
  };

  return (
    <div style={{ maxWidth: 760 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 10 }}>Integrations</h1>
      <p className="admin-note" style={{ marginBottom: 14 }}>
        {scheduled
          ? "Letterboxd and Steam also sync every hour on the live site."
          : "The hourly sync is off until CRON_SECRET is set. Until then, use the buttons here."}
      </p>
      {services.map(s => {
        const info = INFO[s.key];
        const status = !s.ready ? "Not set up" : s.lastError ? "Problem" : s.lastSyncAt ? "Working" : "Not synced yet";
        return (
          <section key={s.key} className="admin-service">
            <div>
              <h2>{info.name}</h2>
              <p className="admin-note">{info.does}</p>
              <p className="admin-note" suppressHydrationWarning>{status}{s.lastSyncAt && ` · Last synced ${when(s.lastSyncAt)}`}</p>
              {s.ready && s.lastError && <p className="admin-note problem" suppressHydrationWarning>{s.lastError}{s.lastErrorAt && ` (${when(s.lastErrorAt)})`}</p>}
              {s.key === "letterboxd" && !letterboxdOn && <p className="admin-note">Letterboxd is turned off in Settings, so its films are hidden and only sync when you ask.</p>}
              {!s.ready && info.setup && (
                <p className="admin-note">
                  Set {info.setup.vars}, then redeploy. <a href={info.setup.href} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)" }}>Get it here</a>.
                </p>
              )}
            </div>
            <button type="button" className="admin-btn-primary" disabled={!s.ready || !!busy} onClick={() => sync(s.key)}>
              {busy === s.key ? "Working…" : info.button}
            </button>
          </section>
        );
      })}
    </div>
  );
}
