import { groupBy } from "./group";

export const DEVICES = [
  { key: "desktop", label: "Desktop" },
  { key: "phone", label: "Phone" },
  { key: "mac", label: "Mac" },
] as const;

export type Device = (typeof DEVICES)[number]["key"];

/** Apps under their category, in the order each category first appears. */
export const byCategory = <T extends { category: string }>(apps: T[]) => groupBy(apps, a => a.category || "Other");
