"use server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { normalizePosterUrl } from "@/lib/letterboxd";
import { revalidatePath } from "next/cache";
import { z } from "zod";

type Result = { ok: true; message: string } | { ok: false; error: string };

const Slug = z.string().regex(/^[a-z0-9-]+$/).max(200);

// What the "Copy my posters" bookmark puts on the clipboard.
const ImportSchema = z.object({
  posters: z.array(z.object({ slug: Slug, url: z.string().max(500), custom: z.boolean() })).max(300),
  favorites: z.array(z.object({ slug: Slug, name: z.string().min(1).max(300), url: z.string().max(500) })).max(4),
});

function refresh() {
  for (const path of ["/", "/watched", "/top-4"]) revalidatePath(path);
}

export async function importFromLetterboxd(text: string): Promise<Result> {
  await requireAdmin();

  let json: unknown;
  try { json = JSON.parse(text); } catch { json = null; }
  const parsed = ImportSchema.safeParse(json);
  if (!parsed.success) return { ok: false, error: "That isn't the text the bookmark copies. Click the bookmark on Letterboxd and paste again." };

  const seen = new Map<string, string | null>();
  for (const p of parsed.data.posters) {
    const url = normalizePosterUrl(p.url);
    if (!url) return { ok: false, error: `Unexpected poster address for ${p.slug}.` };
    // A film can appear twice on the page, e.g. in a list; its custom poster wins.
    if (p.custom || !seen.has(p.slug)) seen.set(p.slug, p.custom ? url : null);
  }
  const custom = [...seen].flatMap(([slug, posterUrl]) => (posterUrl ? [{ slug, posterUrl }] : []));

  const favorites = parsed.data.favorites.map((f, order) => {
    const [, filmTitle, year] = f.name.match(/^(.*?)(?: \((\d{4})\))?$/) ?? [];
    return { slug: f.slug, filmTitle: filmTitle || f.name, year: year ?? "", posterUrl: normalizePosterUrl(f.url) ?? "", order };
  });
  if (favorites.some(f => !f.posterUrl)) return { ok: false, error: "Unexpected poster address in your Top 4." };

  // Films seen with their default poster lose any custom one saved earlier.
  await db.$transaction([
    db.letterboxdPoster.deleteMany({ where: { slug: { in: [...seen.keys()] } } }),
    db.letterboxdPoster.createMany({ data: custom }),
    ...(favorites.length ? [db.favoriteFilm.deleteMany(), db.favoriteFilm.createMany({ data: favorites })] : []),
  ]);
  refresh();
  return { ok: true, message: `Imported ${custom.length} custom posters${favorites.length ? " and your Top 4" : ""}` };
}

export async function savePoster(slug: string, input: string): Promise<Result> {
  await requireAdmin();
  const posterUrl = normalizePosterUrl(input);
  if (!posterUrl) return { ok: false, error: "Use a poster address starting with https://a.ltrbxd.com/resized/" };

  const id = Slug.parse(slug);
  const res = await fetch(posterUrl, { signal: AbortSignal.timeout(8000), cache: "no-store" }).catch(() => null);
  if (!res?.ok || !res.headers.get("content-type")?.startsWith("image/")) return { ok: false, error: "That address didn't load an image." };

  await db.letterboxdPoster.upsert({ where: { slug: id }, create: { slug: id, posterUrl }, update: { posterUrl } });
  refresh();
  return { ok: true, message: "Poster saved" };
}

export async function resetPoster(slug: string): Promise<Result> {
  await requireAdmin();
  await db.letterboxdPoster.deleteMany({ where: { slug: Slug.parse(slug) } });
  refresh();
  return { ok: true, message: "Using the default poster" };
}
