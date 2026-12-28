import Link from "next/link";

export interface FilterTab { label: string; href: string; active: boolean; }

/** Tabs that live in the URL, styled like the Light / Dark / Auto control. */
export function FilterTabs({ label, tabs }: { label: string; tabs: FilterTab[] }) {
  return (
    <nav className="filter-tabs" aria-label={label}>
      {tabs.map(t => (
        <Link key={t.href} href={t.href} scroll={false} aria-current={t.active ? "true" : undefined}>{t.label}</Link>
      ))}
    </nav>
  );
}
