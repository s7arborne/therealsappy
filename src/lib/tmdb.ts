export interface FilmMatch { tmdbId: number; title: string; year: string; posterUrl: string; }

export const tmdbReady = () => !!process.env.TMDB_READ_TOKEN;

/** Turns TMDB's film records into what the Top 4 stores. */
export function parseTmdbFilm(film: unknown): FilmMatch | null {
  const f = (film ?? {}) as { id?: number; title?: string; release_date?: string; poster_path?: string | null };
  if (!f.id || !f.title) return null;
  return {
    tmdbId: f.id,
    title: f.title,
    year: f.release_date?.slice(0, 4) ?? "",
    posterUrl: f.poster_path ? `https://image.tmdb.org/t/p/w500${f.poster_path}` : "",
  };
}

async function tmdb(path: string): Promise<Record<string, unknown>> {
  if (!tmdbReady()) throw new Error("TMDB_READ_TOKEN is not set.");
  const res = await fetch(`https://api.themoviedb.org/3/${path}`, {
    headers: { Authorization: `Bearer ${process.env.TMDB_READ_TOKEN}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  }).catch(() => { throw new Error("TMDB didn't answer."); });
  if (res.status === 401) throw new Error("TMDB rejected the token. Check TMDB_READ_TOKEN.");
  if (!res.ok) throw new Error(`TMDB answered ${res.status}.`);
  return res.json();
}

export async function searchFilms(query: string): Promise<FilmMatch[]> {
  const { results } = await tmdb(`search/movie?${new URLSearchParams({ query })}`);
  return (Array.isArray(results) ? results : []).flatMap(r => parseTmdbFilm(r) ?? []).slice(0, 10);
}

export async function getFilm(id: number): Promise<FilmMatch | null> {
  return parseTmdbFilm(await tmdb(`movie/${id}`));
}

export async function checkTmdb(): Promise<void> {
  await tmdb("configuration");
}
