import { JSDOM } from "jsdom";
import { fetchPublic } from "@/lib/public-fetch";

/** What autofill found: a name, and the icon as a data URL for the browser to upload. */
export interface SiteInfo { name: string; icon: string; }

const ICON_TYPES = ["image/png", "image/jpeg", "image/webp", "image/x-icon", "image/vnd.microsoft.icon"]; // no SVG

/** Reads a page's name and the addresses of its icons, best first. */
export function parseSiteInfo(html: string, pageUrl: string): { name: string; icons: string[] } {
  const doc = new JSDOM(html).window.document;
  const meta = (key: string) => doc.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.getAttribute("content")?.trim() ?? "";
  const resolve = (href: string) => { try { return new URL(href, pageUrl).href; } catch { return ""; } };

  if (new URL(pageUrl).hostname === "play.google.com") {
    return { name: meta("og:title").replace(/ - Apps on Google Play$/, ""), icons: [meta("og:image")].filter(Boolean) };
  }

  const icons = [...doc.querySelectorAll("link[rel][href]")].flatMap(link => {
    const rel = (link.getAttribute("rel") ?? "").toLowerCase();
    const href = link.getAttribute("href") ?? "";
    const touch = /apple-touch-icon/.test(rel);
    if (!(touch || rel.split(/\s+/).includes("icon")) || link.getAttribute("type") === "image/svg+xml" || /\.svg([?#]|$)/i.test(href)) return [];
    return [{ url: resolve(href), size: parseInt(link.getAttribute("sizes") ?? "", 10) || (touch ? 180 : 32) }];
  }).sort((a, b) => b.size - a.size).map(i => i.url);

  const title = doc.title.trim();
  return {
    name: meta("application-name") || meta("og:site_name") || title.split(/\s+[|–—·:-]\s+/)[0] || title,
    icons: [...new Set([...icons, resolve("/apple-touch-icon.png"), resolve("/favicon.ico")])].filter(Boolean),
  };
}

/** The id and country in an App Store address. */
export function appStoreId(address: string): { id: string; country: string } | null {
  const m = address.match(/^https:\/\/apps\.apple\.com\/(?:([a-z]{2})\/)?app\/(?:[^/?#]+\/)?id(\d+)/i);
  return m ? { id: m[2], country: m[1]?.toLowerCase() ?? "us" } : null;
}

async function describe(address: string): Promise<{ name: string; icons: string[] }> {
  const store = appStoreId(address);
  if (store) {
    // Apple's public lookup. The store page itself only has the App Store's own icon.
    const res = await fetchPublic(`https://itunes.apple.com/lookup?id=${store.id}&country=${store.country}`, 1_000_000);
    const app = JSON.parse(res.body.toString("utf8")).results?.[0] as { trackName?: string; artworkUrl512?: string } | undefined;
    return { name: app?.trackName ?? "", icons: app?.artworkUrl512 ? [app.artworkUrl512] : [] };
  }
  const page = await fetchPublic(address, 5_000_000);
  if (page.type !== "text/html") throw new Error("Not a web page");
  return parseSiteInfo(page.body.toString("utf8"), page.url);
}

export async function fetchSiteInfo(address: string): Promise<SiteInfo> {
  const { name, icons } = await describe(address);
  for (const url of icons.slice(0, 5)) {
    const icon = await fetchPublic(url, 1_000_000).catch(() => null);
    if (icon && ICON_TYPES.includes(icon.type)) {
      return { name: name.slice(0, 120), icon: `data:${icon.type};base64,${icon.body.toString("base64")}` };
    }
  }
  return { name: name.slice(0, 120), icon: "" };
}
