const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

// Control characters aren't allowed in XML at all, not even escaped.
const xml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"']/g, c => ENTITIES[c]);

export interface FeedItem { title: string; url: string; date: Date | null; html: string; category: string; }

export function buildFeed({ title, description, site, items }: { title: string; description: string; site: string; items: FeedItem[] }): string {
  // Readers show the text away from the site, so links inside it need the full address.
  const absolute = (html: string) => html.replace(/(\s(?:href|src)=")\/(?!\/)/g, `$1${site}/`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${xml(title)}</title>
<link>${xml(site)}/thoughts</link>
<description>${xml(description)}</description>
<language>en</language>
<atom:link href="${xml(site)}/rss.xml" rel="self" type="application/rss+xml"/>
${items.map(i => `<item>
<title>${xml(i.title)}</title>
<link>${xml(i.url)}</link>
<guid isPermaLink="true">${xml(i.url)}</guid>${i.date ? `
<pubDate>${i.date.toUTCString()}</pubDate>` : ""}${i.category ? `
<category>${xml(i.category)}</category>` : ""}
<description>${xml(absolute(i.html))}</description>
</item>`).join("\n")}
</channel>
</rss>
`;
}
