import { getMusic, getSiteSettings, getSocials } from "@/lib/content";
import { Sidebar } from "@/components/public/Sidebar";
import { Aurora } from "@/components/public/Aurora";
import { MobileNav } from "@/components/public/MobileNav";
import { KeyboardNav } from "@/components/public/KeyboardNav";
import { ContactModal } from "@/components/public/ContactModal";
import { MusicPlayer } from "@/components/public/MusicPlayer";

// The menus show contact links from the database, so pages without data of their own refresh too.
export const revalidate = 60;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [settings, socials, music] = await Promise.all([
    getSiteSettings(),
    getSocials(),
    getMusic(),
  ]);

  const logoText = settings?.logoText ?? "Sappy";

  return (
    <>
      <a href="#content" className="skip-link">Skip to content</a>
      <Aurora />
      <Sidebar logoText={logoText} socials={socials} />
      <MobileNav logoText={logoText} socials={socials} />
      <MusicPlayer picks={[...music.songs, ...music.playlists]}>
        <main className="site-main">
          <div className="site-panel" id="content" tabIndex={-1}>
            {children}
          </div>
        </main>
      </MusicPlayer>
      <KeyboardNav />
      <ContactModal socials={socials} />
    </>
  );
}
