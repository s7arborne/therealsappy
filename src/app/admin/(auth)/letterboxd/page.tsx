export const dynamic = "force-dynamic";
import { requireAdmin } from "@/lib/auth";
import { getFavoriteFilms, getLetterboxdDiary, getLetterboxdUsername } from "@/lib/content";
import { LetterboxdClient } from "./LetterboxdClient";

export default async function LetterboxdPage() {
  await requireAdmin();
  const username = await getLetterboxdUsername();
  const [diary, favorites] = await Promise.all([
    username ? getLetterboxdDiary(username) : [],
    getFavoriteFilms(),
  ]);
  // A rewatched film appears in the diary more than once but has one poster.
  const films = [...new Map(diary.filter(e => e.slug).map(e => [e.slug, e])).values()];
  return <LetterboxdClient username={username} films={films} favorites={favorites} />;
}
