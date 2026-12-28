import { Gamepad2 } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { FilterTabs } from "@/components/public/FilterTabs";
import { GameCard, GameCover } from "@/components/public/GameCard";
import { MediaGrid } from "@/components/public/MediaGrid";
import { PageHeader } from "@/components/public/PageHeader";
import { PlatformIcon } from "@/components/public/PlatformIcon";
import { RatingStars } from "@/components/public/RatingStars";
import { SectionEntry } from "@/components/public/SectionEntry";
import { SectionHeader } from "@/components/public/SectionHeader";
import { getGameLogs, getGames, getSocials } from "@/lib/content";
import { formatDay } from "@/lib/dates";
import { GAME_STATUSES, platformList } from "@/lib/games";

export const metadata: Metadata = { title: "Games", description: "What I'm playing, and everything I've played." };

type Query = { status?: string | string[]; platform?: string | string[] };
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function GamesPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const [games, logs, socials] = await Promise.all([getGames(), getGameLogs(5), getSocials()]);

  const statuses = [...new Set([...GAME_STATUSES, ...games.map(g => g.status)])].filter(s => games.some(g => g.status === s));
  const platforms = [...new Set(games.flatMap(g => platformList(g.platform)))].sort();
  const status = statuses.find(s => s === one(query.status)) ?? "";
  const platform = platforms.find(p => p === one(query.platform)) ?? "";
  const shown = games.filter(g => (!status || g.status === status) && (!platform || platformList(g.platform).includes(platform)));

  const href = (next: { status?: string; platform?: string }) => {
    const params = new URLSearchParams(Object.entries({ status, platform, ...next }).filter(([, v]) => v));
    return params.size ? `/games?${params}` : "/games";
  };

  const favorites = games.filter(g => g.favoritePosition).sort((a, b) => a.favoritePosition! - b.favoritePosition!);
  const playing = games.filter(g => g.status === "Now Playing");
  const profiles = ["steam", "twitch"].flatMap(p => socials.find(s => s.platform === p) ?? []);

  return (
    <div className="section-page">
      <PageHeader title="Games" intro="What I'm playing, replaying, and fully intending to finish someday." />
      {profiles.length > 0 && (
        <div className="profile-links">
          {profiles.map(s => (
            <a key={s.id} href={s.url} target="_blank" rel="me noopener noreferrer"><PlatformIcon platform={s.platform} />{s.label}</a>
          ))}
        </div>
      )}

      {favorites.length > 0 && (
        <section className="page-section">
          <SectionHeader title="Top 4 Games" />
          <div className="poster-grid top-four">
            {favorites.map(g => <GameCard key={g.id} game={g} meta={g.stars ? <RatingStars stars={g.stars} /> : g.platform} />)}
          </div>
        </section>
      )}

      {playing.length > 0 && (
        <section className="page-section">
          <SectionHeader title="Now Playing" />
          <div className="poster-grid top-four">
            {playing.map(g => <GameCard key={g.id} game={g} meta={[g.platform, g.hours && `${g.hours} h`].filter(Boolean).join(" · ")} />)}
          </div>
        </section>
      )}

      {logs.length > 0 && (
        <section className="page-section">
          <SectionHeader title="Recent Logs" />
          <div className="entry-list">
            {logs.map(l => (
              <SectionEntry key={l.id} meta={formatDay(l.date)} title={l.game.title} href={`/games/${l.game.slug}`}
                tag={l.replay ? "Replay" : undefined}
                description={l.stars || l.note ? <><RatingStars stars={l.stars} />{l.stars && l.note ? " — " : ""}{l.note}</> : undefined}
                thumb={<span className="game-thumb"><GameCover game={l.game} sizes="56px" /></span>} />
            ))}
          </div>
        </section>
      )}

      <section id="library">
        {games.length === 0
          ? <EmptyState icon={Gamepad2} title="No games yet">{"They'll show up here once there are some."}</EmptyState>
          : <>
              <SectionHeader title="Library" />
              <div className="filter-rows">
                {statuses.length > 1 && (
                  <FilterTabs label="Status" tabs={["", ...statuses].map(s => ({ label: s || "All", href: href({ status: s }), active: s === status }))} />
                )}
                {platforms.length > 1 && (
                  <FilterTabs label="Platform" tabs={["", ...platforms].map(p => ({ label: p || "Any platform", href: href({ platform: p }), active: p === platform }))} />
                )}
              </div>
              {shown.length === 0
                ? <EmptyState icon={Gamepad2} title="Nothing matches">Try another status or platform.</EmptyState>
                : <MediaGrid min={140}>
                    {shown.map(g => (
                      <GameCard key={g.id} game={g} meta={<><RatingStars stars={g.stars} />{g.stars ? " · " : ""}{g.status}</>} />
                    ))}
                  </MediaGrid>}
            </>}
      </section>
    </div>
  );
}
