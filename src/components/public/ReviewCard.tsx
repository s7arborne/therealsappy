import Image from "next/image";
import type { Watched } from "@prisma/client";
import { htmlToText } from "@/lib/markdown";
import { RatingStars } from "./RatingStars";

/** A film review cut to a few lines, linking to the full text on Letterboxd. */
export function ReviewCard({ film }: { film: Watched }) {
  const excerpt = <p className="review-text">{htmlToText(film.reviewHtml)}</p>;
  return (
    <article className="entry-card review-card">
      {film.posterUrl && <Image src={film.posterUrl} alt="" width={56} height={84} className="review-poster" />}
      <div className="entry-content">
        <h3 className="entry-title">{film.filmTitle}{film.year && ` (${film.year})`}</h3>
        <RatingStars stars={film.stars} />
        {film.hasSpoilers
          ? <details className="review-spoiler"><summary>Contains spoilers. Show anyway</summary>{excerpt}</details>
          : excerpt}
        {film.link && (
          <a href={film.link} target="_blank" rel="noopener noreferrer" className="sec-link review-link"
            aria-label={`Read the full review of ${film.filmTitle} on Letterboxd`}>
            Read on Letterboxd →
          </a>
        )}
      </div>
    </article>
  );
}
