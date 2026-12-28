"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isAllowedImage } from "@/lib/image-hosts";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";
import { autoSlug, freeSlug, slugify } from "@/lib/slug";
import { imagesIn } from "@/lib/thoughts";

const Id = z.string().min(1);
const NO_TITLE = "Give the post a title first. Only journal entries can go without.";

const ThoughtSchema = z.object({
  type: z.enum(["blog", "journal"]),
  slug: z.string().trim().max(120), // empty follows the title
  title: z.string().trim().max(200),
  topic: z.string().trim().max(60),
  imageUrl: z.string().refine(u => !u || isAllowedImage(u), "Upload the cover again."),
  bodyMd: z.string().trim().max(200_000, "This post is too long to save."),
  isNew: z.boolean(),
  published: z.boolean(),
  publishedAt: z.union([z.literal(""), z.iso.date("Pick a date.")]), // empty until it goes live
  /** Pictures seen while writing. Those no longer used anywhere are deleted. */
  release: z.array(z.string()).max(500).default([]),
}).superRefine((t, ctx) => {
  if (!t.published) return; // drafts can be half finished
  if (t.type === "blog" && !t.title) ctx.addIssue({ code: "custom", message: NO_TITLE });
  else if (!t.bodyMd) ctx.addIssue({ code: "custom", message: "Write something first." });
});

const todayUtc = () => new Date().toISOString().slice(0, 10);

export async function saveThought(id: string | null, input: z.input<typeof ThoughtSchema>): Promise<{ error: string } | { id: string; slug: string }> {
  await requireAdmin();
  const parsed = ThoughtSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { release, publishedAt: day, ...data } = parsed.data;
  const before = id ? await db.thought.findUnique({ where: { id: Id.parse(id) } }) : null;
  if (id && !before) return { error: "This post was deleted in the meantime." };

  // An address already in use online only changes when it was edited on purpose.
  if (!before || data.slug !== before.slug) {
    const base = slugify(data.slug) || autoSlug(data.title, data.type, day || todayUtc());
    const taken = await db.thought.findMany({ where: { slug: { startsWith: base }, id: { not: before?.id } }, select: { slug: true } });
    data.slug = freeSlug(base, taken.map(t => t.slug));
  }

  const publishedAt = day || data.published ? new Date(day || todayUtc()) : null;
  const saved = before
    ? await db.thought.update({ where: { id: before.id }, data: { ...data, publishedAt } })
    : await db.thought.create({ data: { ...data, publishedAt } });
  if (release.length) await releaseImages(...imagesIn(...release));
  if (saved.published || before?.published) revalidateSite();
  return { id: saved.id, slug: saved.slug };
}

export async function deleteThought(id: string) {
  await requireAdmin();
  const removed = await db.thought.delete({ where: { id: Id.parse(id) } });
  await releaseImages(removed.imageUrl, ...imagesIn(removed.bodyMd));
  revalidateSite();
}

/** Returns what is missing when the post can't go live yet. */
export async function toggleThoughtPublished(id: string, published: boolean): Promise<string | void> {
  await requireAdmin();
  const thought = await db.thought.findUniqueOrThrow({ where: { id: Id.parse(id) } });
  if (z.boolean().parse(published)) {
    if (thought.type !== "journal" && !thought.title) return NO_TITLE;
    if (!thought.bodyMd) return "Write something first.";
  }
  await db.thought.update({ where: { id: thought.id }, data: { published, publishedAt: thought.publishedAt ?? (published ? new Date(todayUtc()) : null) } });
  revalidateSite();
}
