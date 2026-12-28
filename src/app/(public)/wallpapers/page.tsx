import { Monitor } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { FilterTabs } from "@/components/public/FilterTabs";
import { PageHeader } from "@/components/public/PageHeader";
import { WallpaperGrid } from "@/components/public/WallpaperGrid";
import { getWallpapers } from "@/lib/content";
import { workshopUrl } from "@/lib/workshop";

export const metadata: Metadata = { title: "Wallpapers", description: "Backgrounds for desktop and phone." };

export default async function WallpapersPage({ searchParams }: { searchParams: Promise<{ device?: string | string[] }> }) {
  const device = (await searchParams).device === "phone" ? "phone" : "desktop";
  const items = (await getWallpapers()).filter(w => w.device === device);

  return (
    <div>
      <PageHeader title="Wallpapers" intro="Backgrounds for desktop and phone." />
      <FilterTabs label="Device" tabs={[
        { label: "Desktop", href: "/wallpapers", active: device === "desktop" },
        { label: "Phone", href: "/wallpapers?device=phone", active: device === "phone" },
      ]} />
      {items.length === 0
        ? <EmptyState icon={Monitor} title={`No ${device} wallpapers yet`}>{"They'll show up here once they're published."}</EmptyState>
        : <WallpaperGrid key={device} device={device} items={items.flatMap(w => w.media ? [{
            id: w.id, title: w.title, alt: w.title, src: w.media.displayUrl, thumb: w.media.thumbUrl, fullUrl: w.media.url,
            blur: w.media.blur, width: w.media.width, height: w.media.height,
            workshopUrl: w.workshopId ? workshopUrl(w.workshopId) : undefined,
          }] : [])} />}
    </div>
  );
}
