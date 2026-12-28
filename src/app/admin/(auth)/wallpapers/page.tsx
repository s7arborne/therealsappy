export const dynamic = "force-dynamic";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { WallpapersClient } from "./WallpapersClient";

export default async function AdminWallpapersPage() {
  await requireAdmin();
  const wallpapers = await db.wallpaper.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }], include: { media: true } });
  return <WallpapersClient wallpapers={wallpapers} />;
}
