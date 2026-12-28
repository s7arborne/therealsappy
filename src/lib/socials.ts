import type { Social } from "@prisma/client";

export const PLATFORMS = [
  { key: "linkedin", label: "LinkedIn" },
  { key: "twitter", label: "X" },
  { key: "instagram", label: "Instagram" },
  { key: "github", label: "GitHub" },
  { key: "letterboxd", label: "Letterboxd" },
  { key: "steam", label: "Steam" },
  { key: "spotify", label: "Spotify" },
  { key: "twitch", label: "Twitch" },
  { key: "email", label: "Email" },
  { key: "link", label: "Other link" },
];

const PRIMARY = ["linkedin", "twitter", "instagram"];

/** LinkedIn, X and Instagram, in that order, for the compact row in the menus. */
export function primarySocials(socials: Social[]): Social[] {
  return PRIMARY.flatMap(p => socials.find(s => s.platform === p) ?? []);
}

/** Every profile link except email, with the primary three first. */
export function profileSocials(socials: Social[]): Social[] {
  const first = primarySocials(socials);
  return [...first, ...socials.filter(s => s.platform !== "email" && !first.includes(s))];
}
