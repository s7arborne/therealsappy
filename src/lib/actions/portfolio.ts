"use server";
import { head } from "@vercel/blob";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isAllowedImage } from "@/lib/image-hosts";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";
import { freeSlug, slugify } from "@/lib/slug";
import { imagesIn } from "@/lib/thoughts";

type Result = { error?: string };

const Id = z.string().min(1);
const Ids = z.array(Id);
const Markdown = z.string().trim().max(100_000);
const Picture = z.string().refine(u => !u || isAllowedImage(u), "Upload the image again.");
const Month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use a month like 2026-05.").transform(m => new Date(`${m}-01`));

// ---------- Intro and résumé ----------

const ProfileSchema = z.object({ introMd: Markdown, resumeUrl: z.string().max(1000) });

export async function saveProfile(input: z.input<typeof ProfileSchema>): Promise<Result> {
  await requireAdmin();
  const { introMd, resumeUrl } = ProfileSchema.parse(input);
  const before = await db.portfolioProfile.findUnique({ where: { id: "default" } });
  if (resumeUrl && resumeUrl !== before?.resumeUrl) {
    // Throws unless the file really is in this site's own store.
    const file = await head(resumeUrl).catch(() => null);
    if (file?.contentType !== "application/pdf") return { error: "Upload the résumé again, as a PDF." };
  }
  const data = { introMd, resumeUrl };
  await db.portfolioProfile.upsert({ where: { id: "default" }, create: { id: "default", ...data }, update: data });
  await releaseImages(before?.resumeUrl, ...imagesIn(before?.introMd ?? ""));
  revalidateSite();
  return {};
}

// ---------- Case studies ----------

const CaseStudySchema = z.object({
  title: z.string().trim().min(1, "Give the case study a title.").max(200),
  role: z.string().trim().max(200),
  problemMd: Markdown,
  workMd: Markdown,
  outcomeMd: Markdown,
  coverUrl: Picture,
  images: z.array(Picture.refine(Boolean)).max(30),
  projectId: z.string().transform(id => id || null),
  visible: z.boolean(),
});

export async function saveCaseStudy(id: string | null, input: z.input<typeof CaseStudySchema>): Promise<Result> {
  await requireAdmin();
  const parsed = CaseStudySchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const data = parsed.data;
  if (id) {
    const before = await db.caseStudy.findUniqueOrThrow({ where: { id } });
    await db.caseStudy.update({ where: { id }, data });
    await releaseImages(before.coverUrl, ...before.images, ...imagesIn(before.problemMd, before.workMd, before.outcomeMd));
  } else {
    const base = slugify(data.title) || "case-study";
    const [taken, last] = await Promise.all([
      db.caseStudy.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } }),
      db.caseStudy.aggregate({ _max: { order: true } }),
    ]);
    await db.caseStudy.create({ data: { ...data, slug: freeSlug(base, taken.map(c => c.slug)), order: (last._max.order ?? -1) + 1 } });
  }
  revalidateSite();
  return {};
}

export async function deleteCaseStudy(id: string) {
  await requireAdmin();
  const c = await db.caseStudy.delete({ where: { id: Id.parse(id) } });
  await releaseImages(c.coverUrl, ...c.images, ...imagesIn(c.problemMd, c.workMd, c.outcomeMd));
  revalidateSite();
}

export async function toggleCaseStudyVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.caseStudy.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

export async function reorderCaseStudies(ids: string[]) {
  await requireAdmin();
  await db.$transaction(Ids.parse(ids).map((id, order) => db.caseStudy.update({ where: { id }, data: { order } })));
  revalidateSite();
}

// ---------- Experience ----------

const ExperienceSchema = z.object({
  title: z.string().trim().min(1, "Add your role.").max(200),
  company: z.string().trim().min(1, "Add the company or place.").max(200),
  url: z.string().trim().refine(u => !u || (/^https?:\/\//i.test(u) && URL.canParse(u)), "The link should start with https://"),
  location: z.string().trim().max(200),
  startedAt: Month,
  endedAt: z.union([z.literal("").transform(() => null), Month]),
  description: z.string().trim().max(3000),
  visible: z.boolean(),
}).refine(e => !e.endedAt || e.endedAt >= e.startedAt, "The end can't be before the start.");

export async function saveExperience(id: string | null, input: z.input<typeof ExperienceSchema>): Promise<Result> {
  await requireAdmin();
  const parsed = ExperienceSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (id) await db.experience.update({ where: { id }, data: parsed.data });
  else await db.experience.create({ data: parsed.data });
  revalidateSite();
  return {};
}

export async function deleteExperience(id: string) {
  await requireAdmin();
  await db.experience.delete({ where: { id: Id.parse(id) } });
  revalidateSite();
}

export async function toggleExperienceVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.experience.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

// ---------- Skills ----------

const SkillName = z.string().trim().min(1).max(60);
const SkillGroup = z.string().trim().max(60);

/** Adds several skills at once, skipping any already in the list. */
export async function addSkills(names: string[], group: string): Promise<{ added: number }> {
  await requireAdmin();
  const wanted = z.array(SkillName).max(50).parse(names);
  const inGroup = SkillGroup.parse(group);
  const existing = await db.skill.findMany();
  const known = new Set(existing.map(s => s.name.toLowerCase()));
  let order = Math.max(-1, ...existing.map(s => s.order)) + 1;
  const fresh = wanted.filter(n => !known.has(n.toLowerCase()) && known.add(n.toLowerCase()));
  await db.skill.createMany({ data: fresh.map(name => ({ name, group: inGroup, visible: true, order: order++ })) });
  revalidateSite();
  return { added: fresh.length };
}

export async function updateSkill(id: string, name: string, group: string) {
  await requireAdmin();
  await db.skill.update({ where: { id: Id.parse(id) }, data: { name: SkillName.parse(name), group: SkillGroup.parse(group) } });
  revalidateSite();
}

export async function deleteSkill(id: string) {
  await requireAdmin();
  await db.skill.delete({ where: { id: Id.parse(id) } });
  revalidateSite();
}

export async function toggleSkillVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.skill.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

export async function reorderSkills(ids: string[]) {
  await requireAdmin();
  await db.$transaction(Ids.parse(ids).map((id, order) => db.skill.update({ where: { id }, data: { order } })));
  revalidateSite();
}
