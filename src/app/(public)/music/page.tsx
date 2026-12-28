import { Music as MusicIcon } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { PageHeader } from "@/components/public/PageHeader";

export const metadata: Metadata = { title: "Music" };

export default function MusicPage() {
  return (
    <div className="section-page">
      <PageHeader title="Music" intro="Playlists and songs I have on repeat." />
      <EmptyState icon={MusicIcon} title="Nothing playing yet">Playlists and top songs will show up here.</EmptyState>
    </div>
  );
}
