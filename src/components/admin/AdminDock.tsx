"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, Film, Gamepad2, LayoutDashboard, PenLine, UtensilsCrossed } from "lucide-react";

const ITEMS = [
  { href: "", label: "Home", Icon: LayoutDashboard },
  { href: "/thoughts/new", label: "Write", Icon: PenLine },
  { href: "/games?new=1", label: "Game", Icon: Gamepad2 },
  { href: "/watched?new=1", label: "Film", Icon: Film },
  { href: "/food?new=1", label: "Food", Icon: UtensilsCrossed },
  { href: "/photos", label: "Photo", Icon: Camera },
];

/** One tap to log something, along the bottom of a phone. */
export function AdminDock({ basePath }: { basePath: string }) {
  const pathname = usePathname();
  return (
    <nav className="admin-dock" aria-label="Quick add">
      {ITEMS.map(({ href, label, Icon }) => {
        const path = `/${basePath}${href}`;
        return (
          <Link key={label} href={path} aria-current={pathname === path.split("?")[0] ? "page" : undefined}>
            <Icon size={20} strokeWidth={1.7} aria-hidden />{label}
          </Link>
        );
      })}
    </nav>
  );
}
