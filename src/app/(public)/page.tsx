import { getSiteSettings, getUpdates, getProjects, getGames, getWatched, getFavoriteFilms, getPublishedThoughts } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import { projectHref } from "@/lib/projects";
import { thoughtTitle } from "@/lib/thoughts";
import { starsText } from "@/lib/stars";
import { format } from "date-fns";
import { Bell, Code2, Film, Gamepad2, PenLine } from "lucide-react";
import { Greeting } from "@/components/public/Greeting";
import { TipsGrid } from "@/components/public/TipsGrid";
import { SectionHeader } from "@/components/public/SectionHeader";
import { DashCard } from "@/components/public/DashCard";
import { PosterCard } from "@/components/public/PosterCard";
import { RatingStars } from "@/components/public/RatingStars";
import { TopFour } from "@/components/public/TopFour";
import type { Metadata } from "next";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return {
    title: s?.name ?? "s7arborne",
    description: s?.tagline ?? "Kept you waiting huh?",
  };
}

export default async function HomePage() {
  const [settings, updates, projects, games, watched, favorites, thoughts] = await Promise.all([
    getSiteSettings(),
    getUpdates(),
    getProjects(),
    getGames(),
    getWatched().then(films => films.slice(0, 6)),
    getFavoriteFilms(),
    getPublishedThoughts(),
  ]);

  const introHtml = settings?.introMd ? renderMarkdown(settings.introMd) : "";
  const playing = games.filter(g => g.status === "Now Playing");
  const name = settings?.name ?? "Sappy";

  return (
    <>
      <Greeting introHtml={introHtml} />
      <TipsGrid name={name} />

      {/* Updates */}
      <section style={{ marginTop: 72 }}>
        <SectionHeader title="Updates" linkLabel="View All →" linkHref="/updates" />
        <div className="dash-grid">
          {updates.slice(0, 4).map(u => (
            <DashCard key={u.id} href={u.link || "/updates"}
              image={u.imageUrl || undefined}
              icon={u.iconUrl || <Bell size={16} strokeWidth={1.7} />}
              title={u.title}
              subtitle={u.description}
              meta={format(new Date(u.date), "MMM yyyy")} />
          ))}
        </div>
      </section>

      {/* Projects */}
      <section style={{ marginTop: 72 }}>
        <SectionHeader title="Projects" linkLabel="View All →" linkHref="/projects" />
        <div className="dash-grid">
          {projects.slice(0, 4).map(p => (
            <DashCard key={p.id} href={projectHref(p)}
              image={p.imageUrl || undefined}
              icon={<Code2 size={16} strokeWidth={1.7} />}
              title={p.title}
              subtitle={p.description || undefined}
              meta={p.tag || undefined} />
          ))}
        </div>
      </section>

      {/* Games */}
      {playing.length > 0 && <section style={{ marginTop: 72 }}>
        <SectionHeader title="Now Playing" linkLabel="View All →" linkHref="/games" />
        <div className="dash-grid">
          {playing.slice(0, 4).map(g => (
            <DashCard key={g.id} href={`/games/${g.slug}`}
              image={g.coverUrl || undefined}
              icon={<Gamepad2 size={16} strokeWidth={1.7} />}
              title={g.title}
              subtitle={`${g.platform}${g.genre ? ` · ${g.genre}` : ""}`}
              meta={g.status} />
          ))}
        </div>
      </section>}

      {/* Thoughts */}
      <section style={{ marginTop: 72 }}>
        <SectionHeader title="Latest Hobby & Thoughts" linkLabel="View All →" linkHref="/thoughts" />
        <div className="dash-grid">
          {thoughts.slice(0, 4).map(t => (
            <DashCard key={t.id} href={`/thoughts/${t.slug}`}
              image={t.imageUrl || undefined}
              icon={<PenLine size={16} strokeWidth={1.7} />}
              title={thoughtTitle(t)}
              subtitle={t.topic || undefined}
              meta={t.publishedAt ? format(new Date(t.publishedAt), "MMM yyyy") : undefined} />
          ))}
        </div>
      </section>

      {/* Top 4 */}
      {favorites.length > 0 && (
        <section style={{ marginTop: 72 }}>
          <SectionHeader title="Top 4 Films" linkLabel="View All →" linkHref="/watched" />
          <TopFour films={favorites} />
        </section>
      )}

      {/* Watched */}
      <section style={{ marginTop: 72 }}>
        <SectionHeader title="Recently Watched" linkLabel="View All →" linkHref="/watched" />
        {watched.some(w => w.posterUrl) ? (
          <div className="poster-grid">
            {watched.filter(w => w.posterUrl).map(w => (
              <PosterCard key={w.id} href={w.link || "/watched"}
                image={w.posterUrl}
                title={`${w.filmTitle}${w.year ? ` (${w.year})` : ""}`}
                meta={<><RatingStars stars={w.stars} />{w.stars ? " · " : ""}{format(w.watchedAt, "MMM yyyy")}</>} />
            ))}
          </div>
        ) : (
          <div className="dash-grid">
            {watched.slice(0, 4).map(w => (
              <DashCard key={w.id} href={w.link || "/watched"}
                icon={<Film size={16} strokeWidth={1.7} />}
                title={`${w.filmTitle}${w.year ? ` (${w.year})` : ""}`}
                subtitle={[starsText(w.stars), w.note].filter(Boolean).join(" — ") || undefined}
                meta={format(w.watchedAt, "MMM yyyy")} />
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer style={{ marginTop: 70, paddingTop: 24, borderTop: "1px solid var(--line)",
        display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10,
        color: "var(--faint)", fontSize: 11.5 }}>
        <span>© 2026 {name}</span>
        <span>Built in the dark</span>
      </footer>
    </>
  );
}
