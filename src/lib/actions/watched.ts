"use server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { isAllowedImage } from "@/lib/image-hosts";
import { textToReview } from "@/lib/markdown";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";
import { starsText } from "@/lib/stars";
import { z } from "zod";

const WatchedSchema = z.object({
  filmTitle: z.string().min(1),
  year: z.string().default(""),
  stars: z.number().int().min(1).max(10).nullable(),
  note: z.string().default(""),
  review: z.string().max(20_000).default(""),
  posterUrl: z.string().default("").refine(u => !u || isAllowedImage(u), "Upload the poster again."),
  link: z.string().default(""),
  watchedAt: z.string().min(1),
  visible: z.boolean().default(true),
});

/** The row for a film added by hand. */
const toRow = ({ review, ...d }: z.infer<typeof WatchedSchema>) =>
  ({ ...d, reviewHtml: textToReview(review), rating: starsText(d.stars), watchedAt: new Date(d.watchedAt) });

export async function createWatched(data: z.infer<typeof WatchedSchema>) {
  await requireAdmin();
  const d = WatchedSchema.parse(data);
  await db.watched.create({ data: toRow(d) });
  revalidateSite();
}

export async function updateWatched(id: string, data: z.infer<typeof WatchedSchema>) {
  await requireAdmin();
  const d = WatchedSchema.parse(data);
  const { feedGuid, posterUrl } = await db.watched.findUniqueOrThrow({ where: { id } });
  // Everything else on a Letterboxd film comes from the feed, which would undo changes here.
  const changes = feedGuid ? { note: d.note, visible: d.visible } : toRow(d);
  await db.watched.update({ where: { id }, data: changes });
  if (!feedGuid && posterUrl !== d.posterUrl) await releaseImages(posterUrl);
  revalidateSite();
}

/** Deletes a film added by hand. One from Letterboxd is hidden, as the next sync would bring it back. */
export async function deleteWatched(id: string): Promise<string | void> {
  await requireAdmin();
  const { feedGuid, posterUrl } = await db.watched.findUniqueOrThrow({ where: { id } });
  if (feedGuid) await db.watched.update({ where: { id }, data: { visible: false } });
  else {
    await db.watched.delete({ where: { id } });
    await releaseImages(posterUrl);
  }
  revalidateSite();
  if (feedGuid) return "Hidden. Films from Letterboxd come back if deleted here.";
}

export async function toggleWatchedVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.watched.update({ where: { id }, data: { visible } });
  revalidateSite();
}
