"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";

const Id = z.string().min(1);
const Day = z.union([z.literal(""), z.iso.date()]).transform(d => (d ? new Date(d) : null));

const NewPhoto = z.object({
  mediaId: Id,
  albumId: Id.nullable(),
  takenAt: Day,
  visible: z.boolean(),
});

const PhotoDetails = z.object({
  albumId: Id.nullable(),
  caption: z.string().trim().max(500),
  alt: z.string().trim().max(500),
  location: z.string().trim().max(200),
  takenAt: Day,
  featured: z.boolean(),
  visible: z.boolean(),
});

const BulkChange = z.object({ albumId: Id.nullable(), visible: z.boolean(), featured: z.boolean() }).partial();

const AlbumSchema = z.object({
  title: z.string().trim().min(1).max(100),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  visible: z.boolean(),
});

/** Adds a photo in front of the others. */
export async function createPhoto(input: z.input<typeof NewPhoto>) {
  await requireAdmin();
  const data = NewPhoto.parse(input);
  const first = await db.photo.aggregate({ _min: { order: true } });
  await db.photo.create({ data: { ...data, order: (first._min.order ?? 1) - 1 } });
  revalidateSite();
}

export async function updatePhoto(id: string, input: z.input<typeof PhotoDetails>) {
  await requireAdmin();
  await db.photo.update({ where: { id: Id.parse(id) }, data: PhotoDetails.parse(input) });
  revalidateSite();
}

export async function updatePhotos(ids: string[], input: z.input<typeof BulkChange>) {
  await requireAdmin();
  await db.photo.updateMany({ where: { id: { in: z.array(Id).parse(ids) } }, data: BulkChange.parse(input) });
  revalidateSite();
}

export async function deletePhotos(ids: string[]) {
  await requireAdmin();
  const where = { id: { in: z.array(Id).min(1).parse(ids) } };
  const photos = await db.photo.findMany({ where, select: { media: { select: { url: true } } } });
  await db.photo.deleteMany({ where });
  await releaseImages(...photos.map(p => p.media.url));
  revalidateSite();
}

export async function reorderPhotos(ids: string[]) {
  await requireAdmin();
  await db.$transaction(z.array(Id).parse(ids).map((id, order) => db.photo.update({ where: { id }, data: { order } })));
  revalidateSite();
}

async function albumTaken(slug: string, exceptId?: string): Promise<boolean> {
  return (await db.album.count({ where: { slug, id: { not: exceptId } } })) > 0;
}

export async function saveAlbum(id: string | null, input: z.infer<typeof AlbumSchema>): Promise<{ error?: string }> {
  await requireAdmin();
  const parsed = AlbumSchema.safeParse(input);
  if (!parsed.success) return { error: "Give the album a title, and an address using only a-z, 0-9 and dashes." };
  if (await albumTaken(parsed.data.slug, id ?? undefined)) return { error: "Another album already uses that address." };
  if (id) await db.album.update({ where: { id }, data: parsed.data });
  else await db.album.create({ data: { ...parsed.data, order: await db.album.count() } });
  revalidateSite();
  return {};
}

/** Removes the album only. Its photos stay, without an album. */
export async function deleteAlbum(id: string) {
  await requireAdmin();
  await db.album.delete({ where: { id: Id.parse(id) } });
  revalidateSite();
}

export async function toggleAlbumVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.album.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

export async function reorderAlbums(ids: string[]) {
  await requireAdmin();
  await db.$transaction(z.array(Id).parse(ids).map((id, order) => db.album.update({ where: { id }, data: { order } })));
  revalidateSite();
}
