import {
  AppWindow, Bell, Briefcase, Camera, Code2, Gamepad2, Home, Monitor, Music, PenLine, Play, UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

export interface NavItem { href: string; label: string; shortcut: string; Icon: LucideIcon; }

export const NAV: NavItem[] = [
  { href: "/", label: "Home", shortcut: "1", Icon: Home },
  { href: "/updates", label: "Updates", shortcut: "2", Icon: Bell },
  { href: "/projects", label: "Projects", shortcut: "3", Icon: Code2 },
  { href: "/games", label: "Games", shortcut: "4", Icon: Gamepad2 },
  { href: "/thoughts", label: "Thoughts", shortcut: "5", Icon: PenLine },
  { href: "/watched", label: "Watched", shortcut: "6", Icon: Play },
];

export const COLLECTION: NavItem[] = [
  { href: "/photos", label: "Photos", shortcut: "7", Icon: Camera },
  { href: "/wallpapers", label: "Wallpapers", shortcut: "8", Icon: Monitor },
  { href: "/food", label: "Food", shortcut: "9", Icon: UtensilsCrossed },
  { href: "/music", label: "Music", shortcut: "M", Icon: Music },
  { href: "/apps", label: "Apps", shortcut: "A", Icon: AppWindow },
  { href: "/portfolio", label: "Portfolio", shortcut: "P", Icon: Briefcase },
];

export function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
