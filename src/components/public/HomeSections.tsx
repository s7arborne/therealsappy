import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Bell, Code2, Film, PenLine, UtensilsCrossed } from "lucide-react";
import { getFavoriteFilms, getFoodSpots, getGames, getHomePhotos, getMusic, getProjects, getPublishedThoughts, getUpdates, getWatched, getWatchlist, latestFilms } from "@/lib/content";
import { formatMonth } from "@/lib/dates";
import { byLastVisit } from "@/lib/food";
import type { HomeKey } from "@/lib/home";
import { projectHref } from "@/lib/projects";
import { starsText } from "@/lib/stars";
import { thoughtTitle } from "@/lib/thoughts";
import { DashCard } from "./DashCard";
import { LastWatched, Watchlist } from "./FilmRows";
import { GameCard } from "./GameCard";
import { PlayCard } from "./MusicPicks";
import { ReviewCard } from "./ReviewCard";
import { SectionHeader } from "./SectionHeader";
import { SpotifyLogo } from "./SpotifyLogo";
import { TopFour } from "./TopFour";

const icon = { size: 16, strokeWidth: 1.7, "aria-hidden": true };

function Section({ id, title, href, children }: { id: string; title: string; href: string; children: ReactNode }) {
  return (
    <section id={id} className="home-section">
      <SectionHeader title={title} linkLabel="View All →" linkHref={href} />
      {children}
    </section>
  );
}

/** Each homepage section. One with nothing to show returns null, heading included. */
export const HOME_RENDERERS: Record<HomeKey, () => Promise<ReactNode>> = {
  async updates() {
    const updates = (await getUpdates()).slice(0, 4);
    return updates.length > 0 && (
      <Section id="updates" title="Updates" href="/updates">
        <div className="dash-grid">
          {updates.map(u => (
            <DashCard key={u.id} href={u.link || "/updates"} image={u.imageUrl || undefined} icon={u.iconUrl || <Bell {...icon} />}
              title={u.title} subtitle={u.description} meta={format(u.date, "MMM yyyy")} />
          ))}
        </div>
      </Section>
    );
  },

  async projects() {
    const projects = (await getProjects()).slice(0, 4);
    return projects.length > 0 && (
      <Section id="projects" title="Projects" href="/projects">
        <div className="dash-grid">
          {projects.map(p => (
            <DashCard key={p.id} href={projectHref(p)} image={p.imageUrl || undefined} icon={<Code2 {...icon} />}
              title={p.title} subtitle={p.description || undefined} meta={p.tag || undefined} />
          ))}
        </div>
      </Section>
    );
  },

  async games() {
    const playing = (await getGames()).filter(g => g.status === "Now Playing").slice(0, 4);
    return playing.length > 0 && (
      <Section id="games" title="Now Playing" href="/games">
        <div className="poster-grid top-four-row">
          {playing.map(g => <GameCard key={g.id} game={g} meta={g.platform} />)}
        </div>
      </Section>
    );
  },

  async thoughts() {
    const thoughts = (await getPublishedThoughts()).slice(0, 4);
    return thoughts.length > 0 && (
      <Section id="thoughts" title="Latest Hobby & Thoughts" href="/thoughts">
        <div className="dash-grid">
          {thoughts.map(t => (
            <DashCard key={t.id} href={`/thoughts/${t.slug}`} image={t.imageUrl || undefined} icon={<PenLine {...icon} />}
              title={thoughtTitle(t)} subtitle={t.topic || undefined} meta={t.publishedAt ? format(t.publishedAt, "MMM yyyy") : undefined} />
          ))}
        </div>
      </Section>
    );
  },

  async films() {
    const films = await getFavoriteFilms();
    return films.length > 0 && <Section id="films" title="Top 4 Films" href="/watched"><TopFour films={films} /></Section>;
  },

  async watched() {
    const [films, watchlist] = await Promise.all([getWatched(), getWatchlist()]);
    const { recent, reviews } = latestFilms(films);
    return (films.length > 0 || watchlist.length > 0) && (
      <>
        {recent.length > 0 ? (
          <Section id="watched" title="Last Watched" href="/watched"><LastWatched films={recent} /></Section>
        ) : films.length > 0 && (
          <Section id="watched" title="Last Watched" href="/watched">
            <div className="dash-grid">
              {films.slice(0, 4).map(w => (
                <DashCard key={w.id} href={w.link || "/watched"} icon={<Film {...icon} />} title={`${w.filmTitle}${w.year ? ` (${w.year})` : ""}`}
                  subtitle={[starsText(w.stars), w.note].filter(Boolean).join(" — ") || undefined} meta={format(w.watchedAt, "MMM yyyy")} />
              ))}
            </div>
          </Section>
        )}
        {reviews.length > 0 && (
          <Section id="reviews" title="Latest Reviews" href="/watched">
            <div className="review-list home-reviews">{reviews.map(f => <ReviewCard key={f.id} film={f} />)}</div>
          </Section>
        )}
        {watchlist.length > 0 && <Section id="watchlist" title="Watchlist" href="/watched"><Watchlist films={watchlist} /></Section>}
      </>
    );
  },

  async photos() {
    const photos = await getHomePhotos();
    return photos.length > 0 && (
      <Section id="photos" title="Photos" href="/photos">
        <div className="poster-grid top-four">
          {photos.map(({ id, media, alt, caption }) => (
            <Link key={id} href={`/photos?photo=${id}`} className="poster-card">
              <span className="poster-frame photo" style={{ backgroundImage: media.blur ? `url(${media.blur})` : undefined } as CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element -- already sized at upload */}
                <img src={media.thumbUrl} alt={alt || caption || "Photo"} width={media.width} height={media.height} loading="lazy" decoding="async" />
              </span>
            </Link>
          ))}
        </div>
      </Section>
    );
  },

  async music() {
    const { profile, profileUrl, songs, playlists } = await getMusic();
    const picks = (playlists.length ? playlists : songs).slice(0, 4);
    return picks.length > 0 && (
      <Section id="music" title="Music" href="/music">
        <div className="poster-grid top-four">
          {picks.map(p => <PlayCard key={p.id} pick={p} />)}
        </div>
        <div className="home-credit"><SpotifyLogo href={profile?.url || profileUrl || "https://open.spotify.com"} /></div>
      </Section>
    );
  },

  async food() {
    const spots = byLastVisit((await getFoodSpots()).filter(s => s.status === "been")).slice(0, 4);
    return spots.length > 0 && (
      <Section id="food" title="Food" href="/food">
        <div className="dash-grid">
          {spots.map(s => (
            <DashCard key={s.id} href="/food" image={s.imageUrl || undefined} icon={<UtensilsCrossed {...icon} />}
              title={s.name} subtitle={s.cuisine || undefined}
              meta={[s.city, s.visits[0] && formatMonth(s.visits[0].date)].filter(Boolean).join(" · ") || undefined} />
          ))}
        </div>
      </Section>
    );
  },
};
