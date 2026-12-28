export const dynamic = "force-dynamic";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/content";
import { db } from "@/lib/db";
import { redirectUri } from "@/lib/spotify";
import { getSpotifyState } from "@/lib/sync/spotify";
import { INTEGRATION_KEYS, isReady } from "@/lib/integrations";
import { IntegrationsClient, type ServiceState } from "./IntegrationsClient";

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<{ spotify?: string | string[] }> }) {
  await requireAdmin();
  const [query, settings, spotify, rows] = await Promise.all([
    searchParams,
    getSiteSettings(),
    getSpotifyState(),
    // Never select `secret` here: these rows go to the browser.
    db.integration.findMany({ select: { key: true, lastSyncAt: true, lastError: true, lastErrorAt: true } }),
  ]);
  const services: ServiceState[] = INTEGRATION_KEYS.map(key => {
    const row = rows.find(r => r.key === key);
    return { key, ready: isReady(key), lastSyncAt: row?.lastSyncAt ?? null, lastError: row?.lastError ?? "", lastErrorAt: row?.lastErrorAt ?? null };
  });
  return <IntegrationsClient services={services} scheduled={!!process.env.CRON_SECRET} letterboxdOn={!!settings?.letterboxdEnabled}
    spotify={spotify} redirectUri={redirectUri()} outcome={typeof query.spotify === "string" ? query.spotify : ""} />;
}
