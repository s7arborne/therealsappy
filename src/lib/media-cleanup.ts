import { del } from "@vercel/blob";
import { db } from "@/lib/db";
import { DEFAULT_OG_IMAGE } from "@/lib/site";

function isBlobUrl(url: string): boolean {
  try { return new URL(url).hostname.endsWith(".public.blob.vercel-storage.com"); } catch { return false; }
}

async function inUse(urls: string[], mediaId?: string): Promise<boolean> {
  if (urls.includes(DEFAULT_OG_IMAGE)) return true;
  const is = { in: urls };
  const mentions = <K extends string>(field: K) => urls.map(u => ({ [field]: { contains: u } }) as Record<K, { contains: string }>);
  const counts = await Promise.all([
    db.update.count({ where: { OR: [{ imageUrl: is }, { iconUrl: is }] } }),
    db.project.count({ where: { OR: [{ imageUrl: is }, ...mentions("bodyMd")] } }),
    db.thought.count({ where: { OR: [{ imageUrl: is }, ...mentions("bodyMd")] } }),
    db.game.count({ where: { OR: [{ coverUrl: is }, ...mentions("reviewMd")] } }),
    db.watched.count({ where: { posterUrl: is } }),
    db.favoriteFilm.count({ where: { posterUrl: is } }),
    db.siteSettings.count({ where: { OR: mentions("introMd") } }),
    db.appItem.count({ where: { iconUrl: is } }),
    db.foodSpot.count({ where: { imageUrl: is } }),
    db.playlist.count({ where: { coverUrl: is } }),
    db.wallpaper.count({ where: { OR: [{ previewUrl: is }, ...(mediaId ? [{ mediaId }] : [])] } }),
    db.caseStudy.count({ where: { OR: [{ coverUrl: is }, { images: { hasSome: urls } }, ...mentions("problemMd"), ...mentions("workMd"), ...mentions("outcomeMd")] } }),
    db.portfolioProfile.count({ where: { OR: [{ resumeUrl: is }, ...mentions("introMd")] } }),
    mediaId ? db.photo.count({ where: { mediaId } }) : 0,
  ]);
  return counts.some(n => n > 0);
}

/**
 * Call after an item was deleted or its picture changed. Removes the files behind each URL,
 * all sizes included, unless something else on the site still uses them. Never throws, so a
 * storage problem can't undo an edit that already went through.
 */
export async function releaseImages(...urls: (string | null | undefined)[]): Promise<void> {
  for (const url of new Set(urls)) {
    if (!url || !isBlobUrl(url)) continue;
    try {
      const media = await db.media.findFirst({ where: { OR: [{ url }, { displayUrl: url }, { thumbUrl: url }] } });
      const files = media ? [...new Set([media.url, media.displayUrl, media.thumbUrl])] : [url];
      if (await inUse(files, media?.id)) continue;
      if (media) await db.media.delete({ where: { id: media.id } });
      await del(files);
    } catch (e) {
      console.error("Could not clean up image", url, e);
    }
  }
}
