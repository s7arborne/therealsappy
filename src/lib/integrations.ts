import { db } from "@/lib/db";
import { igdbReady, searchIgdb } from "@/lib/igdb";
import { steamReady } from "@/lib/steam";
import { spotifyReady } from "@/lib/spotify";
import { syncLetterboxd } from "@/lib/sync/letterboxd";
import { syncSpotify } from "@/lib/sync/spotify";
import { syncSteam } from "@/lib/sync/steam";
import { syncTmdb } from "@/lib/sync/tmdb";
import { tmdbReady } from "@/lib/tmdb";

export const INTEGRATION_KEYS = ["letterboxd", "spotify", "steam", "tmdb", "igdb"] as const;
export type IntegrationKey = (typeof INTEGRATION_KEYS)[number];

const DAY = 24 * 60 * 60 * 1000;

const SERVICES: Record<IntegrationKey, {
  ready: () => boolean;
  sync: () => Promise<{ message: string; changed: boolean }>;
  /** How long to wait between scheduled runs. Left out, it only runs when asked. */
  every?: number;
}> = {
  letterboxd: { ready: () => true, sync: syncLetterboxd, every: 0 },
  spotify: { ready: spotifyReady, sync: syncSpotify, every: 0 },
  steam: { ready: steamReady, sync: syncSteam, every: 0 },
  tmdb: { ready: tmdbReady, sync: syncTmdb, every: 30 * DAY },
  igdb: { ready: igdbReady, sync: async () => { await searchIgdb("Celeste"); return { message: "Connected", changed: false }; } },
};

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
    const { every } = SERVICES[key];
    if (every === undefined || !isReady(key)) return false;
    if (key === "letterboxd" && !settings?.letterboxdEnabled) return false;
    if (key === "spotify" && !rows.some(r => r.key === key && r.secret)) return false; // not connected
    const last = rows.find(r => r.key === key)?.lastSyncAt?.getTime() ?? 0;
    return Date.now() - last >= every;
  });
}
