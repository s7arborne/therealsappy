import type { MetadataRoute } from "next";
import { getGames, getPortfolio, getProjects, getPublishedThoughts } from "@/lib/content";
import { PAGES } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

// Always serve fresh — never pre-render at build time (avoids DB calls during build).
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();

  let thoughts: Awaited<ReturnType<typeof getPublishedThoughts>> = [];
  let games: Awaited<ReturnType<typeof getGames>> = [];
  let projects: Awaited<ReturnType<typeof getProjects>> = [];
  let caseStudies: Awaited<ReturnType<typeof getPortfolio>>["caseStudies"] = [];
  try {
    [thoughts, games, projects, { caseStudies }] = await Promise.all([getPublishedThoughts(), getGames(), getProjects(), getPortfolio()]);
  } catch {
    // DB not reachable at this point — return base URL only.
  }

  return [
    { url: base },
    ...Object.keys(PAGES).map(page => ({ url: `${base}/${page}` })),
    ...games.map(g => ({ url: `${base}/games/${g.slug}` })),
    ...projects.flatMap(p => (p.slug ? [{ url: `${base}/projects/${p.slug}` }] : [])),
    ...caseStudies.map(c => ({ url: `${base}/portfolio/${c.slug}` })),
    ...thoughts.map(t => ({
      url: `${base}/thoughts/${t.slug}`,
      lastModified: t.updatedAt,
    })),
  ];
}
