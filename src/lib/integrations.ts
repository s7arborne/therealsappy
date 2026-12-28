import { db } from "@/lib/db";
import { igdbReady, searchIgdb } from "@/lib/igdb";
import { steamReady } from "@/lib/steam";
import { spotifyReady } from "@/lib/spotify";
import { syncLetterboxd } from "@/lib/sync/letterboxd";
import { syncSpotify } from "@/lib/sync/spotify";
import { syncSteam } from "@/lib/sync/steam";

export const INTEGRATION_KEYS = ["letterboxd", "spotify", "steam", "igdb"] as const;
export type IntegrationKey = (typeof INTEGRATION_KEYS)[number];

const SERVICES: Record<IntegrationKey, {
  ready: () => boolean;
  sync: () => Promise<{ message: string; changed: boolean }>;
  /** Runs with the schedule: every time (15 minutes), or once an hour. Left out, it only runs when asked. */
  scheduled?: "always" | "hourly";
}> = {
  letterboxd: { ready: () => true, sync: syncLetterboxd, scheduled: "always" },
  spotify: { ready: spotifyReady, sync: syncSpotify, scheduled: "hourly" },
  steam: { ready: steamReady, sync: syncSteam, scheduled: "hourly" },
  igdb: { ready: igdbReady, sync: async () => { await searchIgdb("Celeste"); return { message: "Connected", changed: false }; } },
};

// A little under an hour, since runs don't start exactly on time.
const HOURLY = 50 * 60 * 1000;

export const isReady = (key: IntegrationKey) => SERVICES[key].ready();

/** Runs one sync and remembers how it went. Failures are kept for admin; saved content stays as it was. */
export async function runIntegration(key: IntegrationKey): Promise<{ ok: boolean; message: string; changed: boolean }> {
  if (!isReady(key)) return { ok: false, message: "Its key isn't set.", changed: false };
  try {
    const { message, changed } = await SERVICES[key].sync();
    const data = { lastSyncAt: new Date(), lastError: "" };
    await db.integration.upsert({ where: { key }, create: { key, ...data }, update: data });
    return { ok: true, message, changed };
  } catch (e) {
    console.error(`${key} sync failed`, e);
    // Database errors can be long and technical; the services' own messages are short sentences.
    const message = e instanceof Error && e.message.length < 300 ? e.message : "Something went wrong while saving.";
    const data = { lastError: message, lastErrorAt: new Date() };
    await db.integration.upsert({ where: { key }, create: { key, ...data }, update: data });
    return { ok: false, message, changed: false };
  }
}

/** Everything the schedule should run now. */
export async function dueIntegrations(): Promise<IntegrationKey[]> {
  const [settings, rows] = await Promise.all([db.siteSettings.findUnique({ where: { id: "default" } }), db.integration.findMany()]);
  return INTEGRATION_KEYS.filter(key => {
    if (!SERVICES[key].scheduled || !isReady(key)) return false;
    const row = rows.find(r => r.key === key);
    const lastRun = Math.max(row?.lastSyncAt?.getTime() ?? 0, row?.lastErrorAt?.getTime() ?? 0);
    if (SERVICES[key].scheduled === "hourly" && Date.now() - lastRun < HOURLY) return false;
    if (key === "letterboxd" && !settings?.letterboxdEnabled) return false;
    if (key === "spotify" && !row?.secret) return false; // not connected
    return true;
  });
}
