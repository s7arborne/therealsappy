import type { Watched, WatchlistFilm } from "@prisma/client";
import { Repeat } from "lucide-react";
import { formatDay } from "@/lib/dates";
import { PosterCard } from "./PosterCard";
import { RatingStars } from "./RatingStars";

export function LastWatched({ films }: { films: Watched[] }) {
  return (
    <div className="poster-grid top-four">
      {films.map(f => (
        <PosterCard key={f.id} href={f.link || "/watched"} image={f.posterUrl}
          title={`${f.filmTitle}${f.year ? ` (${f.year})` : ""}`}
          meta={
            <>
              <RatingStars stars={f.stars} />{f.stars ? " · " : ""}{formatDay(f.watchedAt)}
              {f.rewatch && <Repeat size={11} strokeWidth={2} aria-label="Rewatch" className="rewatch" />}
            </>
          } />
      ))}
    </div>
  );
}

export function Watchlist({ films }: { films: WatchlistFilm[] }) {
  return (
    <div className="poster-grid top-four">
      {films.map(f => (
        <PosterCard key={f.slug} href={`https://letterboxd.com/film/${f.slug}/`}
          image={f.posterUrl} title={f.filmTitle} meta={f.year || undefined} />
      ))}
    </div>
  );
}
