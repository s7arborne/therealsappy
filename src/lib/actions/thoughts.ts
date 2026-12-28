"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isAllowedImage } from "@/lib/image-hosts";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";
import { freeSlug, slugify } from "@/lib/slug";
import { imagesIn } from "@/lib/thoughts";

const Id = z.string().min(1);

const ThoughtSchema = z.object({
  type: z.enum(["blog", "journal"]),
  slug: z.string().trim().max(120),
  title: z.string().trim().max(200),
  topic: z.string().trim().max(60),
  imageUrl: z.string().refine(u => !u || isAllowedImage(u), "Upload the cover again."),
  bodyMd: z.string().trim().min(1, "Write something first.").max(200_000),
  isNew: z.boolean(),
  published: z.boolean(),
  publishedAt: z.iso.date("Pick a date.").transform(d => new Date(d)),
}).refine(t => t.type === "journal" || t.title, "Blog posts need a title. Only journal entries can go without.");

export async function saveThought(id: string | null, input: z.input<typeof ThoughtSchema>): Promise<{ error?: string }> {
  await requireAdmin();
  const parsed = ThoughtSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const data = parsed.data;
  const before = id ? await db.thought.findUniqueOrThrow({ where: { id } }) : null;

  // An address already in use online only changes when it was edited on purpose.
  if (!before || data.slug !== before.slug) {
    const base = slugify(data.slug || data.title) || `journal-${data.publishedAt.toISOString().slice(0, 10)}`;
    const taken = await db.thought.findMany({ where: { slug: { startsWith: base }, id: { not: before?.id } }, select: { slug: true } });
    data.slug = freeSlug(base, taken.map(t => t.slug));
  }

  if (before) await db.thought.update({ where: { id: before.id }, data });
  else await db.thought.create({ data });
  if (before) await releaseImages(before.imageUrl, ...imagesIn(before.bodyMd));
  revalidateSite();
  return {};
}

export async function deleteThought(id: string) {
  await requireAdmin();
  const removed = await db.thought.delete({ where: { id: Id.parse(id) } });
  await releaseImages(removed.imageUrl, ...imagesIn(removed.bodyMd));
  revalidateSite();
}

export async function toggleThoughtPublished(id: string, published: boolean) {
  await requireAdmin();
  await db.thought.update({ where: { id: Id.parse(id) }, data: { published: z.boolean().parse(published) } });
  revalidateSite();
}
