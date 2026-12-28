import { getSiteSettings, getSocials } from "@/lib/content";
import { Sidebar } from "@/components/public/Sidebar";
import { Aurora } from "@/components/public/Aurora";
import { MobileNav } from "@/components/public/MobileNav";
import { KeyboardNav } from "@/components/public/KeyboardNav";
import { ContactModal } from "@/components/public/ContactModal";

// The menus show contact links from the database, so pages without data of their own refresh too.
export const revalidate = 60;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [settings, socials] = await Promise.all([
    getSiteSettings(),
    getSocials(),
  ]);

  const logoText = settings?.logoText ?? "Sappy";

  return (
    <>
      <a href="#content" className="skip-link">Skip to content</a>
      <Aurora />
      <Sidebar logoText={logoText} socials={socials} />
      <MobileNav logoText={logoText} socials={socials} />
      <main className="site-main">
        <div className="site-panel" id="content" tabIndex={-1}>
          {children}
        </div>
      </main>
      <KeyboardNav />
      <ContactModal socials={socials} />
    </>
  );
}
