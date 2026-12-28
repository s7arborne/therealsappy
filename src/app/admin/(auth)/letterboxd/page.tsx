export const dynamic = "force-dynamic";
import { requireAdmin } from "@/lib/auth";
import { getFavoriteFilms, getLetterboxdUsername, withCustomPosters } from "@/lib/content";
import { db } from "@/lib/db";
import { tmdbReady } from "@/lib/tmdb";
import { LetterboxdClient } from "./LetterboxdClient";

export default async function LetterboxdPage() {
  await requireAdmin();
  const username = await getLetterboxdUsername();
  const [diary, favorites] = await Promise.all([
    db.watched.findMany({ where: { slug: { not: "" } }, orderBy: { watchedAt: "desc" } }).then(withCustomPosters),
    getFavoriteFilms(),
  ]);
  // A rewatched film appears in the diary more than once but has one poster.
  const films = [...new Map(diary.map(e => [e.slug, e])).values()];
  return <LetterboxdClient username={username} films={films} favorites={favorites} canSearch={tmdbReady()} />;
}
