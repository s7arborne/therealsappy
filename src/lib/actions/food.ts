"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isMapsUrl, splitTags } from "@/lib/food";
import { isAllowedImage } from "@/lib/image-hosts";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";

type Result = { error?: string };

const Id = z.string().min(1);
const Short = z.string().trim().max(120);
const Long = z.string().trim().max(5000);
const Day = z.iso.date().transform(d => new Date(d));
const Stars = z.number().int().min(1).max(10).nullable();

const SpotSchema = z.object({
  name: Short.min(1, "Give the place a name."),
  status: z.enum(["been", "wishlist"]),
  city: Short,
  area: Short,
  cuisine: Short,
  priceLevel: z.number().int().min(1).max(4).nullable(),
  mapsUrl: z.string().trim().refine(u => !u || isMapsUrl(u), "That isn't a Google Maps link. Use Share → Copy link in Google Maps."),
  imageUrl: z.string().refine(u => !u || isAllowedImage(u), "Upload the photo again."),
  tags: z.string().max(500).transform(splitTags),
  stars: Stars,
  whatToOrder: Long,
  notes: Long,
  whyGo: Long,
  suggestedBy: Short,
  visible: z.boolean(),
});

const VisitSchema = z.object({ date: Day, note: Long });
const VisitedSchema = VisitSchema.extend({ stars: Stars, whatToOrder: Long });

/** `firstVisit` is only used for a new place, so it can be logged in one go. */
export async function saveFoodSpot(id: string | null, input: z.input<typeof SpotSchema>, firstVisit = ""): Promise<Result> {
  await requireAdmin();
  const parsed = SpotSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const data = parsed.data;

  if (id) {
    const before = await db.foodSpot.findUniqueOrThrow({ where: { id }, select: { imageUrl: true } });
    await db.foodSpot.update({ where: { id }, data });
    await releaseImages(before.imageUrl);
  } else {
    // New places go in front of the others.
    const first = await db.foodSpot.aggregate({ _min: { order: true } });
    const visits = data.status === "been" && firstVisit ? { create: { date: Day.parse(firstVisit) } } : undefined;
    await db.foodSpot.create({ data: { ...data, order: (first._min.order ?? 1) - 1, visits } });
  }
  revalidateSite();
  return {};
}

/** Moves a wishlist place to Been and logs the visit. Everything already filled in is kept. */
export async function markVisited(id: string, input: z.input<typeof VisitedSchema>) {
  await requireAdmin();
  const { date, note, stars, whatToOrder } = VisitedSchema.parse(input);
  await db.foodSpot.update({
    where: { id: Id.parse(id) },
    data: { status: "been", visits: { create: { date, note } }, ...(stars && { stars }), ...(whatToOrder && { whatToOrder }) },
  });
  revalidateSite();
}

export async function saveFoodVisit(spotId: string, visitId: string | null, input: z.input<typeof VisitSchema>) {
  await requireAdmin();
  const data = VisitSchema.parse(input);
  if (visitId) await db.foodVisit.update({ where: { id: Id.parse(visitId) }, data });
  else await db.foodVisit.create({ data: { ...data, spotId: Id.parse(spotId) } });
  revalidateSite();
}

export async function deleteFoodVisit(id: string) {
  await requireAdmin();
  await db.foodVisit.delete({ where: { id: Id.parse(id) } });
  revalidateSite();
}

export async function deleteFoodSpot(id: string) {
  await requireAdmin();
  const removed = await db.foodSpot.delete({ where: { id: Id.parse(id) } });
  await releaseImages(removed.imageUrl);
  revalidateSite();
}

export async function toggleFoodSpotVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.foodSpot.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

export async function reorderFoodSpots(ids: string[]) {
  await requireAdmin();
  await db.$transaction(z.array(Id).parse(ids).map((id, order) => db.foodSpot.update({ where: { id }, data: { order } })));
  revalidateSite();
}
