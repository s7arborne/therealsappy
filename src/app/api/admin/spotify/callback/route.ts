import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_PATH, isAdmin } from "@/lib/auth";
import { runIntegration } from "@/lib/integrations";
import { revalidateSite } from "@/lib/revalidate";
import { redirectUri, spotifyReady } from "@/lib/spotify";
import { STATE_COOKIE, STATE_PATH } from "@/lib/spotify-state";
import { storeConnection } from "@/lib/sync/spotify";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function matches(a: string, b: string): boolean {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

// Spotify sends the browser here after "Connect Spotify".
export async function GET(request: Request) {
  // Built from the site's own address, never from the request.
  const go = (path: string) => NextResponse.redirect(new URL(`/${ADMIN_PATH}${path}`, redirectUri()), 303);
  if (!(await isAdmin())) return go("/login");

  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value ?? "";
  jar.delete({ name: STATE_COOKIE, path: STATE_PATH }); // good for one try

  const query = new URL(request.url).searchParams;
  if (!spotifyReady() || !matches(query.get("state") ?? "", expected)) return go("/integrations?spotify=mismatch");
  const code = query.get("code");
  if (!code) return go(`/integrations?spotify=${query.get("error") === "access_denied" ? "denied" : "failed"}`);

  try {
    await storeConnection(code);
  } catch (e) {
    console.error("Connecting Spotify failed", e);
    return go("/integrations?spotify=failed");
  }
  const { ok, changed } = await runIntegration("spotify");
  if (changed) revalidateSite();
  return go(`/integrations?spotify=${ok ? "connected" : "unsynced"}`);
}
