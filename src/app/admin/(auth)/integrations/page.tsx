export const dynamic = "force-dynamic";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/content";
import { db } from "@/lib/db";
import { INTEGRATION_KEYS, isReady } from "@/lib/integrations";
import { IntegrationsClient, type ServiceState } from "./IntegrationsClient";

export default async function IntegrationsPage() {
  await requireAdmin();
  const [settings, rows] = await Promise.all([
    getSiteSettings(),
    // Never select `secret` here: these rows go to the browser.
    db.integration.findMany({ select: { key: true, lastSyncAt: true, lastError: true, lastErrorAt: true } }),
  ]);
  const services: ServiceState[] = INTEGRATION_KEYS.map(key => {
    const row = rows.find(r => r.key === key);
    return { key, ready: isReady(key), lastSyncAt: row?.lastSyncAt ?? null, lastError: row?.lastError ?? "", lastErrorAt: row?.lastErrorAt ?? null };
  });
  return <IntegrationsClient services={services} scheduled={!!process.env.CRON_SECRET} letterboxdOn={!!settings?.letterboxdEnabled} />;
}
