/**
 * Sets the site's profile links. Shows what would change by default:
 *   npm run socials
 *   npm run socials -- --apply
 * Safe to run again: it updates by platform and leaves email and any other link alone.
 */
import "dotenv/config";
import { db } from "../src/lib/db";

const LINKS = [
  { platform: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/therealsappy/", handle: "therealsappy" },
  { platform: "twitter", label: "X", url: "https://x.com/s7arborne", handle: "s7arborne" },
  { platform: "instagram", label: "Instagram", url: "https://www.instagram.com/therealsappy/", handle: "therealsappy" },
  { platform: "github", label: "GitHub", url: "https://github.com/s7arborne", handle: "s7arborne" },
  { platform: "letterboxd", label: "Letterboxd", url: "https://letterboxd.com/s7arborne", handle: "s7arborne" },
  { platform: "steam", label: "Steam", url: "https://steamcommunity.com/id/s7arborne/", handle: "s7arborne" },
  { platform: "spotify", label: "Spotify", url: "https://open.spotify.com/user/realsappy007", handle: "realsappy007" },
  { platform: "twitch", label: "Twitch", url: "https://www.twitch.tv/s7arborne", handle: "s7arborne" },
];

async function main() {
  const apply = process.argv.includes("--apply");
  const existing = await db.social.findMany();

  for (const [order, link] of LINKS.entries()) {
    const current = existing.find(s => s.platform === link.platform);
    const data = { ...link, order };
    const same = current && Object.entries(data).every(([k, v]) => current[k as keyof typeof data] === v);
    if (same) { console.log(`=  ${link.label}: already ${link.url}`); continue; }
    console.log(current ? `~  ${link.label}: ${current.url} -> ${link.url}` : `+  ${link.label}: ${link.url}`);
    if (!apply) continue;
    if (current) await db.social.update({ where: { id: current.id }, data });
    else await db.social.create({ data });
  }
  console.log(apply ? "\nSaved. Public pages pick this up within a minute." : "\nNothing saved. Add --apply to save these changes.");
}

main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
