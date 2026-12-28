/** Every section the homepage can show, in its default order. */
export const HOME_SECTIONS = [
  { key: "updates", label: "Updates", shows: "First 4 updates" },
  { key: "projects", label: "Projects", shows: "First 4 projects" },
  { key: "games", label: "Now Playing", shows: "Up to 4 games marked Now Playing" },
  { key: "thoughts", label: "Latest Hobby & Thoughts", shows: "Newest 4 posts and entries" },
  { key: "films", label: "Top 4 Films", shows: "The films picked under Letterboxd" },
  { key: "watched", label: "Watched, Reviews and Watchlist", shows: "The last 4 of each from Letterboxd" },
  { key: "photos", label: "Photos", shows: "4 photos, featured ones first" },
  { key: "music", label: "Music", shows: "First 4 playlists, or songs if there are none" },
  { key: "food", label: "Food", shows: "Last 4 places visited" },
] as const;

export type HomeKey = (typeof HOME_SECTIONS)[number]["key"];

/** All sections in the saved order. Ones not saved yet come last and are shown. */
export function arrangeSections(saved: { key: string; visible: boolean; order: number }[]) {
  const byKey = new Map(saved.map(s => [s.key, s]));
  return HOME_SECTIONS
    .map(s => ({ ...s, visible: byKey.get(s.key)?.visible ?? true, order: byKey.get(s.key)?.order ?? Infinity }))
    .sort((a, b) => (a.order === b.order ? 0 : a.order - b.order));
}
