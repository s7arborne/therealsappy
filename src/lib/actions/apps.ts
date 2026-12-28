"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isAllowedImage } from "@/lib/image-hosts";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";
import { fetchSiteInfo, type SiteInfo } from "@/lib/site-info";

const Id = z.string().min(1);

const AppSchema = z.object({
  name: z.string().trim().min(1, "Give the app a name.").max(120),
  category: z.string().trim().max(60),
  reason: z.string().trim().max(300),
  url: z.string().trim().refine(u => !u || (/^https?:\/\//i.test(u) && URL.canParse(u)), "The link should start with https://"),
  iconUrl: z.string().refine(u => !u || isAllowedImage(u), "Upload the icon again."),
  devices: z.array(z.enum(["desktop", "phone", "mac"])).min(1, "Pick at least one device."),
  dailyDriver: z.boolean(),
  visible: z.boolean(),
});

export async function saveApp(id: string | null, input: z.input<typeof AppSchema>): Promise<{ error?: string }> {
  await requireAdmin();
  const parsed = AppSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (id) {
    const before = await db.appItem.findUniqueOrThrow({ where: { id }, select: { iconUrl: true } });
    await db.appItem.update({ where: { id }, data: parsed.data });
    await releaseImages(before.iconUrl);
  } else {
    const last = await db.appItem.aggregate({ _max: { order: true } });
    await db.appItem.create({ data: { ...parsed.data, order: (last._max.order ?? -1) + 1 } });
  }
  revalidateSite();
  return {};
}

export async function deleteApp(id: string) {
  await requireAdmin();
  const removed = await db.appItem.delete({ where: { id: Id.parse(id) } });
  await releaseImages(removed.iconUrl);
  revalidateSite();
}

export async function toggleAppVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.appItem.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

export async function reorderApps(ids: string[]) {
  await requireAdmin();
  await db.$transaction(z.array(Id).parse(ids).map((id, order) => db.appItem.update({ where: { id }, data: { order } })));
  revalidateSite();
}

export async function lookUpSite(address: string): Promise<SiteInfo | { error: string }> {
  await requireAdmin();
  const url = z.string().trim().max(2000).parse(address);
  if (!url.startsWith("https://") || !URL.canParse(url)) return { error: "Paste the app's address first, starting with https://" };
  try {
    const info = await fetchSiteInfo(url);
    return info.name || info.icon ? info : { error: "Nothing useful on that page. Fill in the details by hand." };
  } catch (e) {
    console.warn("Site lookup failed", e);
    return { error: "That site couldn't be read. Fill in the details by hand." };
  }
}
