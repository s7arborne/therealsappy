export const GAME_STATUSES = ["Now Playing", "On Deck", "Completed", "100%'d", "Dropped"];

/** "PC, Switch" as separate names. */
export function platformList(platform: string): string[] {
  return platform.split(/[,/]/).map(p => p.trim()).filter(Boolean);
}
