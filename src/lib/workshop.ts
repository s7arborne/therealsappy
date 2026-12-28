const WALLPAPER_ENGINE_APP = 431960;

/** The item id from a Steam Workshop address, or null for any other address. */
export function workshopId(input: string): string | null {
  let url: URL;
  try { url = new URL(input.trim()); } catch { return null; }
  if (url.protocol !== "https:" || !/^(www\.)?steamcommunity\.com$/.test(url.hostname)) return null;
  if (!/^\/(sharedfiles|workshop)\/filedetails\/?$/.test(url.pathname)) return null;
  const id = url.searchParams.get("id") ?? "";
  return /^\d{1,20}$/.test(id) ? id : null;
}

export function workshopUrl(id: string): string {
  return `https://steamcommunity.com/sharedfiles/filedetails/?id=${id}`;
}

export type WorkshopResult = { title: string; previewUrl: string } | { error: string };

/** Turns one entry of Steam's GetPublishedFileDetails answer into a title and preview. */
export function parseWorkshopItem(item: unknown): WorkshopResult {
  const d = (item ?? {}) as { result?: number; consumer_app_id?: number; title?: string; preview_url?: string };
  if (d.result !== 1 || !d.title) return { error: "Steam couldn't find that item. It may be private or removed. You can fill in the details by hand." };
  if (d.consumer_app_id !== WALLPAPER_ENGINE_APP) return { error: "That Workshop item isn't for Wallpaper Engine." };
  return { title: d.title, previewUrl: d.preview_url?.startsWith("https://") ? d.preview_url : "" };
}

/** Steam's public lookup. It needs no key. */
export async function fetchWorkshopItem(id: string): Promise<WorkshopResult> {
  try {
    const res = await fetch("https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/", {
      method: "POST",
      body: new URLSearchParams({ itemcount: "1", "publishedfileids[0]": id }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Steam answered ${res.status}`);
    return parseWorkshopItem((await res.json())?.response?.publishedfiledetails?.[0]);
  } catch (e) {
    console.error("Workshop lookup failed", e);
    return { error: "Steam didn't answer. Try again, or fill in the details by hand." };
  }
}
