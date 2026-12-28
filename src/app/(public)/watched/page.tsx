import { Film, Repeat } from "lucide-react";
import { format } from "date-fns";
import Image from "next/image";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { PageHeader } from "@/components/public/PageHeader";
import { PosterCard } from "@/components/public/PosterCard";
import { RatingStars } from "@/components/public/RatingStars";
import { ReviewCard } from "@/components/public/ReviewCard";
import { SectionEntry } from "@/components/public/SectionEntry";
import { SectionHeader } from "@/components/public/SectionHeader";
import { TmdbCredit } from "@/components/public/TmdbCredit";
import { TopFour } from "@/components/public/TopFour";
import { getFavoriteFilms, getWatched } from "@/lib/content";
import { formatDay } from "@/lib/dates";

export const revalidate = 60;
export const metadata: Metadata = { title: "Watched" };

export default async function WatchedPage() {
  const [films, favorites] = await Promise.all([getWatched(), getFavoriteFilms()]);
  const recent = films.filter(f => f.posterUrl && f.source !== "letterboxd-undated").slice(0, 4);
  const reviews = films.filter(f => f.reviewHtml).slice(0, 4);

  return (
    <div className="section-page">
      <div className="section-head">
        <PageHeader title="Watched" intro="Films and shows I've been watching lately — usually at hours I shouldn't be awake." />

        {favorites.length > 0 && (
          <section className="page-section">
            <SectionHeader title="Top 4 Films" />
            <TopFour films={favorites} large />
          </section>
        )}

        {recent.length > 0 && (
          <section className="page-section">
            <SectionHeader title="Last Watched" />
            <div className="poster-grid top-four">
              {recent.map(f => (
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
          </section>
        )}

        {reviews.length > 0 && (
          <section className="page-section">
            <SectionHeader title="Reviews" />
            <div className="review-list">{reviews.map(f => <ReviewCard key={f.id} film={f} />)}</div>
          </section>
        )}

        {films.length > 0
          ? <SectionHeader title="Everything" />
          : <EmptyState icon={Film} title="No films yet">{"They'll show up here once there are some."}</EmptyState>}
      </div>

      <div className="entry-list">
        {films.map(f => (
          <SectionEntry key={f.id}
            meta={format(f.watchedAt, "MMM yyyy")}
            title={`${f.filmTitle}${f.year ? ` (${f.year})` : ""}`}
            tag={f.rewatch ? "Rewatch" : undefined}
            description={f.stars || f.note ? <><RatingStars stars={f.stars} />{f.stars && f.note ? " — " : ""}{f.note}</> : undefined}
            href={f.link || undefined}
            thumb={f.posterUrl
              ? <Image src={f.posterUrl} alt="" width={56} height={84} style={{ borderRadius: 6, objectFit: "cover" }} />
              : undefined} />
        ))}
      </div>
      {favorites.some(f => f.tmdbId) && <TmdbCredit />}
    </div>
  );
}
