import { Film } from "lucide-react";
import { format } from "date-fns";
import Image from "next/image";
import { EmptyState } from "@/components/public/EmptyState";
import { LastWatched, Watchlist } from "@/components/public/FilmRows";
import { PageHeader } from "@/components/public/PageHeader";
import { RatingStars } from "@/components/public/RatingStars";
import { ReviewCard } from "@/components/public/ReviewCard";
import { SectionEntry } from "@/components/public/SectionEntry";
import { SectionHeader } from "@/components/public/SectionHeader";
import { TopFour } from "@/components/public/TopFour";
import { getFavoriteFilms, getWatched, getWatchlist, latestFilms } from "@/lib/content";
import { listMeta } from "@/lib/seo";

export const revalidate = 60;
export const metadata = listMeta("watched");

export default async function WatchedPage() {
  const [films, favorites, watchlist] = await Promise.all([getWatched(), getFavoriteFilms(), getWatchlist()]);
  const { recent, reviews } = latestFilms(films);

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
            <LastWatched films={recent} large />
          </section>
        )}

        {reviews.length > 0 && (
          <section className="page-section">
            <SectionHeader title="Latest Reviews" />
            <div className="review-list">{reviews.map(f => <ReviewCard key={f.id} film={f} />)}</div>
          </section>
        )}

        {watchlist.length > 0 && (
          <section className="page-section">
            <SectionHeader title="Watchlist" />
            <Watchlist films={watchlist} large />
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
    </div>
  );
}
