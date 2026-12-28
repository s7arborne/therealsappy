"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import type { Social } from "@prisma/client";
import { COLLECTION, NAV, isActivePath, type NavItem } from "@/lib/nav";
import { SocialRow } from "./SocialRow";
import { ThemeToggle } from "./ThemeToggle";

export function MobileNav({ logoText, socials }: { logoText: string; socials: Social[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const chip = ({ href, label }: NavItem) => {
    const active = isActivePath(pathname, href);
    return (
      <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
        className={`mobile-chip${active ? " active" : ""}`}>
        {label}
      </Link>
    );
  };

  return (
    <>
      <header style={{
        display: "none",
        position: "sticky", top: 0, zIndex: 30,
        background: "var(--sidebar)", backdropFilter: "blur(26px)",
        WebkitBackdropFilter: "blur(26px)", borderBottom: "1px solid var(--line)",
        padding: "12px 16px", alignItems: "center", justifyContent: "space-between",
      }} className="mobile-topbar">
        <Link href="/" style={{ fontFamily: "var(--font-caveat, var(--script))", fontSize: 24 }}>{logoText}</Link>
        <button onClick={() => setOpen(o => !o)} aria-label="Toggle menu" aria-expanded={open}
          style={{ background: "none", border: "none", color: "var(--fg)", cursor: "pointer", padding: 11, margin: -11 }}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>
      {open && (
        <div style={{ display: "none", flexDirection: "column", padding: "8px 12px 16px",
          background: "var(--panel)", borderBottom: "1px solid var(--line)", position: "sticky", top: 53, zIndex: 29,
          maxHeight: "calc(100dvh - 53px)", overflowY: "auto" }}
          className="mobile-menu">
          <nav aria-label="Sections" className="mobile-chips">{NAV.map(chip)}</nav>
          <div className="site-nav-heading">Collection</div>
          <nav aria-label="Collection" className="mobile-chips">{COLLECTION.map(chip)}</nav>
          <div className="site-nav-heading">Stay in touch</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button type="button" className="mobile-chip"
              onClick={() => { setOpen(false); window.dispatchEvent(new Event("open-contact")); }}>
              Contact
            </button>
            <SocialRow socials={socials} />
          </div>
          <div style={{ marginTop: 14 }}><ThemeToggle /></div>
        </div>
      )}
    </>
  );
}
