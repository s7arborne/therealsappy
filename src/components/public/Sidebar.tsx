"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import type { Social } from "@prisma/client";
import { COLLECTION, NAV, isActivePath, type NavItem } from "@/lib/nav";
import { SocialRow } from "./SocialRow";
import { ThemeToggle } from "./ThemeToggle";

interface SidebarProps {
  logoText: string;
  socials: Social[];
}

export function Sidebar({ logoText, socials }: SidebarProps) {
  const pathname = usePathname();

  const link = ({ href, label, shortcut, Icon }: NavItem) => {
    const active = isActivePath(pathname, href);
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined}
        className={`site-nav-link${active ? " active" : ""}`}>
        <Icon size={18} strokeWidth={1.7} aria-hidden />
        <span className="site-nav-label">{label}</span>
        <span className="nav-num" aria-hidden>{shortcut}</span>
      </Link>
    );
  };

  return (
    <aside className="site-sidebar" aria-label="Site navigation">
      <Link href="/" className="site-logo">{logoText}</Link>

      <div className="site-nav-scroll">
        <nav aria-label="Sections">{NAV.map(link)}</nav>

        <div className="site-nav-heading">Collection</div>
        <nav aria-label="Collection">{COLLECTION.map(link)}</nav>

        <div className="site-nav-heading">Stay in touch</div>
        <button type="button" className="site-nav-link" onClick={() => window.dispatchEvent(new Event("open-contact"))}>
          <MessageCircle size={18} strokeWidth={1.7} aria-hidden />
          <span className="site-nav-label">Contact</span>
          <span className="nav-num" aria-hidden>/</span>
        </button>
        <SocialRow socials={socials} />
      </div>

      <ThemeToggle />
    </aside>
  );
}
