export const DEVICES = [
  { key: "desktop", label: "Desktop" },
  { key: "phone", label: "Phone" },
  { key: "mac", label: "Mac" },
] as const;

export type Device = (typeof DEVICES)[number]["key"];

/** Apps under their category, in the order each category first appears. */
export function byCategory<T extends { category: string }>(apps: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const app of apps) {
    const name = app.category || "Other";
    groups.set(name, [...(groups.get(name) ?? []), app]);
  }
  return [...groups];
}
