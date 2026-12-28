import { getPublishedThoughts, getSiteSettings } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import { buildFeed } from "@/lib/rss";
import { siteUrl } from "@/lib/site";
import { thoughtTitle } from "@/lib/thoughts";

export const dynamic = "force-dynamic";

export async function GET() {
  const [settings, thoughts] = await Promise.all([getSiteSettings(), getPublishedThoughts()]);
  const site = siteUrl();
  const feed = buildFeed({
    title: `${settings?.name ?? "Sappy"} · Thoughts`,
    description: "Notes on what I'm learning, building, and obsessing over.",
    site,
    items: thoughts.slice(0, 30).map(t => ({
      title: thoughtTitle(t), url: `${site}/thoughts/${t.slug}`, date: t.publishedAt, category: t.topic, html: renderMarkdown(t.bodyMd),
    })),
  });
  return new Response(feed, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, s-maxage=300" } });
}
