import { Monitor } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { PageHeader } from "@/components/public/PageHeader";

export const metadata: Metadata = { title: "Wallpapers" };

export default function WallpapersPage() {
  return (
    <div className="section-page">
      <PageHeader title="Wallpapers" intro="Backgrounds for desktop and phone." />
      <EmptyState icon={Monitor} title="No wallpapers yet">{"They'll show up here once they're published."}</EmptyState>
    </div>
  );
}
