import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { dueIntegrations, runIntegration } from "@/lib/integrations";
import { revalidateSite } from "@/lib/revalidate";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const digest = (s: string) => createHash("sha256").update(s).digest();

// Called by the schedule in vercel.json, which sends CRON_SECRET as a bearer token.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const keys = await dueIntegrations();
  const results = await Promise.all(keys.map(async key => [key, await runIntegration(key)] as const));
  if (results.some(([, r]) => r.changed)) revalidateSite();
  return NextResponse.json(Object.fromEntries(results.map(([key, r]) => [key, { ok: r.ok, message: r.message }])));
}
