"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { igdbReady, searchIgdb, type GameMatch } from "@/lib/igdb";
import { isAllowedImage } from "@/lib/image-hosts";
import { releaseImages } from "@/lib/media-cleanup";
import { revalidateSite } from "@/lib/revalidate";
import { starsText } from "@/lib/stars";
import { steamCover, type SteamGame } from "@/lib/steam";
import { getSteamLibrary } from "@/lib/sync/steam";

const Id = z.string().min(1);
const Day = z.union([z.literal(""), z.iso.date()]).transform(d => (d ? new Date(d) : null));
const Stars = z.number().int().min(1).max(10).nullable();

const GameSchema = z.object({
  title: z.string().trim().min(1).max(200),
  platform: z.string().trim().max(200),
  genre: z.string().trim().max(200),
  status: z.string().trim().min(1).max(40),
  coverUrl: z.string().refine(u => !u || isAllowedImage(u), "Unexpected cover address"),
  stars: Stars,
  reviewMd: z.string().max(50_000),
  hours: z.number().min(0).max(100_000).nullable(),
  hoursOverridden: z.boolean(),
  startedAt: Day,
  finishedAt: Day,
  favoritePosition: z.number().int().min(1).max(4).nullable(),
  igdbId: z.number().int().positive().nullable(),
  visible: z.boolean(),
});

const LogSchema = z.object({ date: z.iso.date().transform(d => new Date(d)), stars: Stars, note: z.string().trim().max(5000), replay: z.boolean() });

/** A page address from the title. Accents are dropped, and repeats get a number. */
async function freeSlug(title: string): Promise<string> {
  const base = title.normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "game";
  const taken = new Set((await db.game.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map(g => g.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

async function lastOrder(): Promise<number> {
  return ((await db.game.aggregate({ _max: { order: true } }))._max.order ?? -1) + 1;
}

/** Saves a game. Taking a Top 4 place moves out whichever game had it. */
export async function saveGame(id: string | null, input: z.input<typeof GameSchema>) {
  await requireAdmin();
  const parsed = GameSchema.parse(input);
  const data = { ...parsed, rating: starsText(parsed.stars) };
  const before = id ? await db.game.findUniqueOrThrow({ where: { id } }) : null;
  // Hours changed by hand on a Steam game stay that way.
  if (before?.steamAppId && data.hours !== before.hours && data.hours !== null) data.hoursOverridden = true;

  const fresh = before ? null : { slug: await freeSlug(data.title), order: await lastOrder() };
  await db.$transaction([
    ...(data.favoritePosition ? [db.game.updateMany({ where: { favoritePosition: data.favoritePosition, id: { not: id ?? undefined } }, data: { favoritePosition: null } })] : []),
    before
      ? db.game.update({ where: { id: before.id }, data: { ...data, slug: before.slug ?? await freeSlug(data.title) } })
      : db.game.create({ data: { ...data, ...fresh! } }),
  ]);
  await releaseImages(before?.coverUrl);
  revalidateSite();
}

export async function deleteGame(id: string) {
  await requireAdmin();
  const removed = await db.game.delete({ where: { id: Id.parse(id) } });
  await releaseImages(removed.coverUrl);
  revalidateSite();
}

export async function toggleGameVisible(id: string, visible: boolean) {
  await requireAdmin();
  await db.game.update({ where: { id: Id.parse(id) }, data: { visible: z.boolean().parse(visible) } });
  revalidateSite();
}

export async function reorderGames(ids: string[]) {
  await requireAdmin();
  await db.$transaction(z.array(Id).parse(ids).map((id, i) => db.game.update({ where: { id }, data: { order: i } })));
  revalidateSite();
}

export async function saveGameLog(gameId: string, logId: string | null, input: z.input<typeof LogSchema>) {
  await requireAdmin();
  const data = LogSchema.parse(input);
  if (logId) await db.gameLog.update({ where: { id: Id.parse(logId) }, data });
  else await db.gameLog.create({ data: { ...data, gameId: Id.parse(gameId) } });
  revalidateSite();
}

export async function deleteGameLog(id: string) {
  await requireAdmin();
  await db.gameLog.delete({ where: { id: Id.parse(id) } });
  revalidateSite();
}

export async function findGames(query: string): Promise<{ games: GameMatch[] } | { error: string }> {
  await requireAdmin();
  const q = z.string().trim().min(1).max(200).parse(query);
  if (!igdbReady()) return { error: "IGDB isn't set up yet. See Integrations." };
  try { return { games: await searchIgdb(q) }; }
  catch (e) { return { error: e instanceof Error ? e.message : "The search failed." }; }
}

export async function listSteamGames(): Promise<{ games: (SteamGame & { added: boolean })[] } | { error: string }> {
  await requireAdmin();
  try {
    const [library, mine] = await Promise.all([getSteamLibrary(), db.game.findMany({ where: { steamAppId: { not: null } }, select: { steamAppId: true } })]);
    const added = new Set(mine.map(g => g.steamAppId));
    return { games: library.map(g => ({ ...g, added: added.has(g.appId) })) };
  } catch (e) { return { error: e instanceof Error ? e.message : "Steam couldn't be reached." }; }
}

/** Adds the picked games. One already typed in by hand is linked to Steam instead of added twice. */
export async function addSteamGames(appIds: number[], input: { status: string; visible: boolean }): Promise<{ message: string } | { error: string }> {
  await requireAdmin();
  const ids = new Set(z.array(z.number().int().positive()).min(1).max(100).parse(appIds));
  const { status, visible } = GameSchema.pick({ status: true, visible: true }).parse(input);
  const same = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  let added = 0, linked = 0;
  try {
    const picked = (await getSteamLibrary()).filter(g => ids.has(g.appId));
    const existing = await db.game.findMany();
    let order = await lastOrder();
    for (const g of picked) {
      if (existing.some(e => e.steamAppId === g.appId)) continue;
      const mine = existing.find(e => !e.steamAppId && same(e.title) === same(g.name));
      const coverUrl = mine?.coverUrl || await steamCover(g.appId);
      if (mine) {
        await db.game.update({ where: { id: mine.id }, data: { steamAppId: g.appId, coverUrl, hours: mine.hours ?? g.hours, hoursOverridden: mine.hours !== null } });
        linked++;
      } else {
        await db.game.create({ data: { title: g.name, slug: await freeSlug(g.name), platform: "PC", status, visible, coverUrl, hours: g.hours, steamAppId: g.appId, order: order++ } });
        added++;
      }
    }
  } catch (e) { return { error: e instanceof Error && e.message.length < 200 ? e.message : "Adding the games failed." }; }
  finally { if (added + linked) revalidateSite(); }
  return { message: [added && `${added} added`, linked && `${linked} linked to games you already had`].filter(Boolean).join(", ") || "Nothing new to add" };
}
