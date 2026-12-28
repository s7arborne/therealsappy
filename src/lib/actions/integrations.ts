"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { INTEGRATION_KEYS, runIntegration, type IntegrationKey } from "@/lib/integrations";
import { revalidateSite } from "@/lib/revalidate";

export async function syncNow(key: IntegrationKey): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const { ok, message, changed } = await runIntegration(z.enum(INTEGRATION_KEYS).parse(key));
  if (changed) revalidateSite();
  return { ok, message };
}
