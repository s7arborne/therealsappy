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
// "#" is an old placeholder for "no link", so it's saved as none.
const Link = z.string().trim().transform(u => (u === "#" ? "" : u))
  .refine(u => !u || (/^https?:\/\//i.test(u) && URL.canParse(u)), "Links should start with https://");

const ProjectSchema = z.object({
  title: z.string().trim().min(1, "Give the project a title.").max(200),
  tag: z.string().trim().max(60),
  status: z.string().trim().max(40),
  tags: z.array(z.string().trim().min(1).max(40)).max(20),
  url: Link,
  repoUrl: Link,
  imageUrl: z.string().refine(u => !u || isAllowedImage(u), "Upload the cover again."),
  description: z.string().trim().max(1000),
  bodyMd: z.string().trim().max(200_000),
  hasPage: z.boolean(),
  featured: z.boolean(),
  visible: z.boolean(),
}).refine(p => !p.hasPage || p.bodyMd || p.description, "Write something for the project's page first.");

export async function saveProject(id: string | null, input: z.input<typeof ProjectSchema>): Promise<{ error?: string }> {
  await requireAdmin();
  const parsed = ProjectSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { hasPage, ...data } = parsed.data;
  const before = id ? await db.project.findUniqueOrThrow({ where: { id } }) : null;

  // The address stays the same once made, even if the title changes.
  let slug = hasPage ? before?.slug ?? null : null;
  if (hasPage && !slug) {
    const base = slugify(data.title) || "project";
    slug = freeSlug(base, (await db.project.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map(p => p.slug));
  }

  if (before) {
    await db.project.update({ where: { id: before.id }, data: { ...data, slug } });
    await releaseImages(before.imageUrl, ...imagesIn(before.bodyMd));
  } else {
    const last = await db.project.aggregate({ _max: { order: true } });
    await db.project.create({ data: { ...data, slug, order: (last._max.order ?? -1) + 1 } });
  }
  revalidateSite();
  return {};
}

export async function deleteProject(id: string) {
  await requireAdmin();
  const removed = await db.project.delete({ where: { id: Id.parse(id) } });
  await releaseImages(removed.imageUrl, ...imagesIn(removed.bodyMd));
  revalidateSite();
}

export async function toggleProjectVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.project.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

export async function reorderProjects(ids: string[]) {
  await requireAdmin();
  await db.$transaction(z.array(Id).parse(ids).map((id, order) => db.project.update({ where: { id }, data: { order } })));
  revalidateSite();
}
