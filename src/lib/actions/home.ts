"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { HOME_SECTIONS, type HomeKey } from "@/lib/home";
import { revalidateSite } from "@/lib/revalidate";

const KEYS = HOME_SECTIONS.map(s => s.key) as [HomeKey, ...HomeKey[]];
const Sections = z.array(z.object({ key: z.enum(KEYS), visible: z.boolean() })).length(KEYS.length)
  .refine(list => new Set(list.map(s => s.key)).size === list.length, "Each section can appear once.");

/** Saves the whole homepage: every section, in order. */
export async function saveHomeSections(input: z.input<typeof Sections>) {
  await requireAdmin();
  const sections = Sections.parse(input);
  await db.$transaction(sections.map(({ key, visible }, order) =>
    db.homeSection.upsert({ where: { key }, create: { key, visible, order }, update: { visible, order } })));
  revalidateSite();
}
