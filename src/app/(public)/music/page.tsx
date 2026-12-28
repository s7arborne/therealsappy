import { ArrowUpRight, ListMusic, Music as MusicIcon } from "lucide-react";
import type { Metadata } from "next";
import { CoverCard } from "@/components/public/CoverCard";
import { EmptyState } from "@/components/public/EmptyState";
import { FilterTabs } from "@/components/public/FilterTabs";
import { PageHeader } from "@/components/public/PageHeader";
import { RemoteArt } from "@/components/public/RemoteArt";
import { SectionHeader } from "@/components/public/SectionHeader";
import { SpotifyLogo } from "@/components/public/SpotifyLogo";
import { getMusic } from "@/lib/content";
import { RANGES } from "@/lib/spotify";

export const metadata: Metadata = { title: "Music", description: "Playlists and songs I have on repeat." };

export default async function MusicPage({ searchParams }: { searchParams: Promise<{ range?: string | string[] }> }) {
  const [query, { profile, profileUrl, playlists, tracks }] = await Promise.all([searchParams, getMusic()]);
  const range = RANGES.find(r => r.slug && r.slug === query.range) ?? RANGES[0];
  const songs = tracks.filter(t => t.range === range.key);

  return (
    <div className="section-page">
      <PageHeader title="Music" intro="Playlists and songs I have on repeat." />

      {(profile || profileUrl) && (
        <div className="music-profile">
          {profile && (
            <a href={profile.url || profileUrl} target="_blank" rel="me noopener noreferrer" className="music-person">
              <span className="music-avatar"><RemoteArt src={profile.imageUrl} size={44} /></span>
              <span><strong>{profile.name}</strong><small>Profile on Spotify</small></span>
            </a>
          )}
          <SpotifyLogo href={profile?.url || profileUrl || "https://open.spotify.com"} />
        </div>
      )}

      {playlists.length === 0 && tracks.length === 0 && (
        <EmptyState icon={MusicIcon} title="Nothing playing yet">Playlists and top songs will show up here.</EmptyState>
      )}

      {playlists.length > 0 && (
        <section className="page-section">
          <SectionHeader title="Top playlists" />
          <div className="poster-grid top-four">
            {playlists.map(p => <CoverCard key={p.id} href={p.url} image={p.coverUrl} icon={ListMusic} title={p.title} meta="Open on Spotify" />)}
          </div>
        </section>
      )}

      {tracks.length > 0 && (
        <section className="page-section">
          <SectionHeader title="Top songs" />
          <FilterTabs label="Period" tabs={RANGES.map(r => ({ label: r.label, href: r.slug ? `/music?range=${r.slug}` : "/music", active: r === range }))} />
          {songs.length === 0
            ? <EmptyState icon={MusicIcon} title="Not enough listening in this period" />
            : (
              <div className="entry-card app-card">
                <ol className="app-list">
                  {songs.map(t => (
                    <li key={t.rank}>
                      <a href={t.url} target="_blank" rel="noopener noreferrer" className="app-row">
                        <span className="song-rank">{t.rank}</span>
                        <span className="song-art"><RemoteArt src={t.artUrl} size={46} /></span>
                        <div>
                          <h3 className="dash-title">{t.title}</h3>
                          <p>{t.artist}</p>
                        </div>
                        <ArrowUpRight size={16} strokeWidth={1.7} aria-hidden />
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            )}
        </section>
      )}
    </div>
  );
}
