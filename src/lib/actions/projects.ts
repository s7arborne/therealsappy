"use server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";
import { z } from "zod";

const ProjectSchema = z.object({
  title: z.string().min(1),
  tag: z.string().default(""),
  url: z.string().default(""),
  imageUrl: z.string().default(""),
  description: z.string().default(""),
  featured: z.boolean().default(false),
  visible: z.boolean().default(true),
  order: z.number().int().default(0),
});

export async function createProject(data: z.infer<typeof ProjectSchema>) {
  await requireAdmin();
  await db.project.create({ data: ProjectSchema.parse(data) });
  revalidateSite();
}

export async function updateProject(id: string, data: z.infer<typeof ProjectSchema>) {
  await requireAdmin();
  const before = await db.project.findUnique({ where: { id }, select: { imageUrl: true } });
  await db.project.update({ where: { id }, data: ProjectSchema.parse(data) });
  await releaseImages(before?.imageUrl);
  revalidateSite();
}

export async function deleteProject(id: string) {
  await requireAdmin();
  const removed = await db.project.delete({ where: { id } });
  await releaseImages(removed.imageUrl);
  revalidateSite();
}

export async function toggleProjectVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.project.update({ where: { id }, data: { visible } });
  revalidateSite();
}

export async function reorderProjects(ids: string[]) {
  await requireAdmin();
  await db.$transaction(ids.map((id, i) => db.project.update({ where: { id }, data: { order: i } })));
  revalidateSite();
}
