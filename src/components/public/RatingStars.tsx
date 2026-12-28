/** A rating held as half stars (1 to 10), drawn as text so it sits in any line. */
export function RatingStars({ stars }: { stars: number | null | undefined }) {
  if (!stars) return null;
  return (
    <span className="rating-stars">
      <span aria-hidden>{"★".repeat(Math.floor(stars / 2))}{stars % 2 ? "½" : ""}</span>
      <span className="sr-only">{stars / 2} out of 5 stars</span>
    </span>
  );
}
