export const dynamic = "force-dynamic";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PhotosClient } from "./PhotosClient";

export default async function AdminPhotosPage() {
  await requireAdmin();
  const [photos, albums] = await Promise.all([
    db.photo.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }], include: { media: true, album: true } }),
    db.album.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { photos: true } } } }),
  ]);
  return <PhotosClient photos={photos} albums={albums} />;
}
