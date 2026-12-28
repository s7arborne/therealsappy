export const dynamic = "force-dynamic";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { igdbReady } from "@/lib/igdb";
import { steamReady } from "@/lib/steam";
import { GamesClient } from "./GamesClient";

export default async function GamesPage() {
  await requireAdmin();
  const games = await db.game.findMany({ orderBy: { order: "asc" }, include: { logs: { orderBy: { date: "desc" } } } });
  return <GamesClient games={games} canSearch={igdbReady()} canImport={steamReady()} />;
}
