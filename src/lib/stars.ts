/** Text form of a half-star rating, 1 to 10: 9 becomes "★★★★½". */
export function starsText(stars: number | null | undefined): string {
  return stars ? "★".repeat(Math.floor(stars / 2)) + (stars % 2 ? "½" : "") : "";
}
