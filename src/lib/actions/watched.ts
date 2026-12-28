"use server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { revalidateSite } from "@/lib/revalidate";
import { starsText } from "@/lib/stars";
import { z } from "zod";

const WatchedSchema = z.object({
  filmTitle: z.string().min(1),
  year: z.string().default(""),
  stars: z.number().int().min(1).max(10).nullable(),
  note: z.string().default(""),
  link: z.string().default(""),
  watchedAt: z.string().min(1),
  visible: z.boolean().default(true),
});

export async function createWatched(data: z.infer<typeof WatchedSchema>) {
  await requireAdmin();
  const d = WatchedSchema.parse(data);
  await db.watched.create({ data: { ...d, rating: starsText(d.stars), watchedAt: new Date(d.watchedAt) } });
  revalidateSite();
}

export async function updateWatched(id: string, data: z.infer<typeof WatchedSchema>) {
  await requireAdmin();
  const d = WatchedSchema.parse(data);
  const { feedGuid } = await db.watched.findUniqueOrThrow({ where: { id } });
  // Everything else on a Letterboxd film comes from the feed, which would undo changes here.
  const changes = feedGuid ? { note: d.note, visible: d.visible } : { ...d, rating: starsText(d.stars), watchedAt: new Date(d.watchedAt) };
  await db.watched.update({ where: { id }, data: changes });
  revalidateSite();
}

/** Deletes a film added by hand. One from Letterboxd is hidden, as the next sync would bring it back. */
export async function deleteWatched(id: string): Promise<string | void> {
  await requireAdmin();
  const { feedGuid } = await db.watched.findUniqueOrThrow({ where: { id } });
  if (feedGuid) await db.watched.update({ where: { id }, data: { visible: false } });
  else await db.watched.delete({ where: { id } });
  revalidateSite();
  if (feedGuid) return "Hidden. Films from Letterboxd come back if deleted here.";
}

export async function toggleWatchedVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.watched.update({ where: { id }, data: { visible } });
  revalidateSite();
}
