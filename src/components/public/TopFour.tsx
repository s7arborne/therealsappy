import type { FavoriteFilm } from "@prisma/client";
import { PosterCard } from "./PosterCard";

export function TopFour({ films, large = false }: { films: FavoriteFilm[]; large?: boolean }) {
  return (
    <div className={`poster-grid ${large ? "top-four" : "top-four-row"}`}>
      {films.map(f => (
        <PosterCard key={f.slug} href={f.tmdbId ? `https://letterboxd.com/tmdb/${f.tmdbId}/` : `https://letterboxd.com/film/${f.slug}/`}
          image={f.posterUrl} title={f.filmTitle} meta={f.year || undefined} />
      ))}
    </div>
  );
}
