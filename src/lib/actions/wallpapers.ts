"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";
import { fetchWorkshopItem, workshopId, type WorkshopResult } from "@/lib/workshop";

const Id = z.string().min(1);
const Device = z.enum(["desktop", "phone"]);
const Title = z.string().trim().min(1).max(200);

const NewImage = z.object({ mediaId: Id, title: Title, device: Device, visible: z.boolean() });
const ImageDetails = NewImage.omit({ mediaId: true });
const EngineItem = z.object({ title: Title, url: z.string(), mediaId: Id, visible: z.boolean() });

/** New wallpapers go in front of the others. */
async function firstOrder(): Promise<number> {
  const first = await db.wallpaper.aggregate({ _min: { order: true } });
  return (first._min.order ?? 1) - 1;
}

export async function createWallpaper(input: z.infer<typeof NewImage>) {
  await requireAdmin();
  const data = NewImage.parse(input);
  await db.wallpaper.create({ data: { ...data, order: await firstOrder() } });
  revalidateSite();
}

export async function updateWallpaper(id: string, input: z.infer<typeof ImageDetails>) {
  await requireAdmin();
  await db.wallpaper.update({ where: { id: Id.parse(id) }, data: ImageDetails.parse(input) });
  revalidateSite();
}

export async function lookUpWorkshopItem(url: string): Promise<WorkshopResult> {
  await requireAdmin();
  const id = workshopId(z.string().parse(url));
  return id ? fetchWorkshopItem(id) : { error: "Paste a Steam Workshop address, like https://steamcommunity.com/sharedfiles/filedetails/?id=…" };
}

export async function saveEngineWallpaper(id: string | null, input: z.infer<typeof EngineItem>): Promise<{ error?: string }> {
  await requireAdmin();
  const parsed = EngineItem.safeParse(input);
  if (!parsed.success) return { error: "A title and a preview image are both needed." };
  const { url, ...rest } = parsed.data;
  // The preview was uploaded just before this, so don't leave it behind when the item is refused.
  const refuse = async (error: string) => {
    await releaseImages((await db.media.findUnique({ where: { id: rest.mediaId } }))?.url);
    return { error };
  };
  const workshop = workshopId(url);
  if (!workshop) return refuse("That isn't a Steam Workshop address.");
  if (await db.wallpaper.count({ where: { workshopId: workshop, id: { not: id ?? undefined } } })) {
    return refuse("You've already added that Workshop item.");
  }

  const data = { ...rest, workshopId: workshop, kind: "engine", device: "desktop" };
  if (id) {
    const before = await db.wallpaper.findUnique({ where: { id }, select: { media: { select: { url: true } } } });
    await db.wallpaper.update({ where: { id }, data });
    await releaseImages(before?.media?.url);
  } else {
    await db.wallpaper.create({ data: { ...data, order: await firstOrder() } });
  }
  revalidateSite();
  return {};
}

export async function deleteWallpaper(id: string) {
  await requireAdmin();
  const removed = await db.wallpaper.delete({ where: { id: Id.parse(id) }, include: { media: true } });
  await releaseImages(removed.media?.url, removed.previewUrl);
  revalidateSite();
}

export async function toggleWallpaperVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.wallpaper.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

export async function reorderWallpapers(ids: string[]) {
  await requireAdmin();
  await db.$transaction(z.array(Id).parse(ids).map((id, order) => db.wallpaper.update({ where: { id }, data: { order } })));
  revalidateSite();
}
