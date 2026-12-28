export const MAX_SONGS = 50;
export const MAX_PLAYLISTS = 12;

/** Something the mini player can play. */
export interface Pick { id: string; kind: "song" | "playlist"; title: string; by: string; url: string; art: string; }

/** The song after or before the current one, or null at either end and for playlists, which play through by themselves. */
export function neighbour(picks: Pick[], current: Pick | null, step: 1 | -1): Pick | null {
  if (current?.kind !== "song") return null;
  const songs = picks.filter(p => p.kind === "song");
  const at = songs.findIndex(p => p.id === current.id);
  return at < 0 ? null : songs[at + step] ?? null;
}
