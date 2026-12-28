import type { MetadataRoute } from "next";
import { getGames, getPublishedThoughts } from "@/lib/content";

// Always serve fresh — never pre-render at build time (avoids DB calls during build).
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL ?? "http://localhost:3000";

  let thoughts: Awaited<ReturnType<typeof getPublishedThoughts>> = [];
  let games: Awaited<ReturnType<typeof getGames>> = [];
  try {
    [thoughts, games] = await Promise.all([getPublishedThoughts(), getGames()]);
  } catch {
    // DB not reachable at this point — return base URL only.
  }

  return [
    { url: base, lastModified: new Date() },
    { url: `${base}/photos` },
    { url: `${base}/wallpapers` },
    { url: `${base}/food` },
    { url: `${base}/music` },
    { url: `${base}/apps` },
    { url: `${base}/games` },
    { url: `${base}/watched` },
    ...games.map(g => ({ url: `${base}/games/${g.slug}` })),
    ...thoughts.map(t => ({
      url: `${base}/thoughts/${t.slug}`,
      lastModified: t.updatedAt,
    })),
  ];
}
