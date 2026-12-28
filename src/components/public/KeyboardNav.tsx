"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { COLLECTION, NAV } from "@/lib/nav";
import { shortcutBlocked } from "@/lib/shortcuts";

const ROUTES = new Map([...NAV, ...COLLECTION].map(n => [n.shortcut.toLowerCase(), n.href]));

// Single-key shortcuts jump straight to each section's page.
export function KeyboardNav() {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const href = ROUTES.get(e.key.toLowerCase());
      if (!href || shortcutBlocked(e)) return;
      e.preventDefault();
      router.push(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
  return null;
}
