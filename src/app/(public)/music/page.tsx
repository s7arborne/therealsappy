import { Music as MusicIcon } from "lucide-react";
import { EmptyState } from "@/components/public/EmptyState";
import { PlayCard, SongRow } from "@/components/public/MusicPicks";
import { PageHeader } from "@/components/public/PageHeader";
import { RemoteArt } from "@/components/public/RemoteArt";
import { SectionHeader } from "@/components/public/SectionHeader";
import { SpotifyLogo } from "@/components/public/SpotifyLogo";
import { getMusic } from "@/lib/content";
import { listMeta } from "@/lib/seo";

export const metadata = listMeta("music");

export default async function MusicPage() {
  const { profile, profileUrl, songs, playlists } = await getMusic();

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

      {playlists.length === 0 && songs.length === 0 && (
        <EmptyState icon={MusicIcon} title="Nothing playing yet">Songs and playlists will show up here.</EmptyState>
      )}

      {songs.length > 0 && (
        <section className="page-section">
          <SectionHeader title="Songs" />
          <div className="entry-card app-card"><ul className="app-list">{songs.map(s => <SongRow key={s.id} pick={s} />)}</ul></div>
        </section>
      )}

      {playlists.length > 0 && (
        <section className="page-section">
          <SectionHeader title="Playlists" />
          <div className="poster-grid top-four">{playlists.map(p => <PlayCard key={p.id} pick={p} />)}</div>
        </section>
      )}
    </div>
  );
}
