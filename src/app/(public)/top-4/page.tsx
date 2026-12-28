import { getFavoriteFilms } from "@/lib/content";
import { PageHeader } from "@/components/public/PageHeader";
import { PosterCard } from "@/components/public/PosterCard";
import type { Metadata } from "next";

export const revalidate = 60;
export const metadata: Metadata = { title: "Top 4" };

export default async function TopFourPage() {
  const films = await getFavoriteFilms();
  return (
    <div className="section-page">
      <PageHeader title="Top 4" intro="My four favorite films, straight from my Letterboxd profile." />
      <div className="poster-grid top-four">
        {films.map(f => (
          <PosterCard key={f.slug} href={`https://letterboxd.com/film/${f.slug}/`}
            image={f.posterUrl} title={f.filmTitle} meta={f.year || undefined} />
        ))}
      </div>
    </div>
  );
}
