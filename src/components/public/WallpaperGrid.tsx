"use client";
import { Download } from "lucide-react";
import { Lightbox, type LightboxItem } from "./Lightbox";
import { MediaGrid } from "./MediaGrid";
import { useLightboxParam } from "./useLightboxParam";

export interface WallpaperItem extends LightboxItem {
  title: string;
  thumb: string;
  fullUrl: string;
  workshopUrl?: string; // set for Wallpaper Engine items, which open on Steam
}

function DownloadLink({ item, compact }: { item: WallpaperItem; compact?: boolean }) {
  return (
    <a href={`${item.fullUrl}?download=1`} download className="wallpaper-download" aria-label={`Download ${item.title}, ${item.width} by ${item.height} pixels`}>
      <Download size={15} strokeWidth={1.7} aria-hidden />{!compact && <span>Download {item.width} × {item.height}</span>}
    </a>
  );
}

export function WallpaperGrid({ items, device }: { items: WallpaperItem[]; device: "desktop" | "phone" }) {
  const images = items.filter(i => !i.workshopUrl)
    .map(i => ({ ...i, caption: <><span className="lightbox-title">{i.title}</span><DownloadLink item={i} /></> }));
  const view = useLightboxParam("wallpaper", images.map(i => i.id));

  return (
    <>
      <MediaGrid min={device === "phone" ? 130 : 260}>
        {items.map(i => {
          const frame = (
            <span className={`poster-frame ${device === "phone" ? "phone" : "wide"}`} style={i.blur ? { backgroundImage: `url(${i.blur})` } : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized at upload */}
              <img src={i.thumb} alt={i.alt} width={i.width} height={i.height} loading="lazy" decoding="async" />
            </span>
          );
          return i.workshopUrl ? (
            <a key={i.id} href={i.workshopUrl} target="_blank" rel="noopener noreferrer" className="poster-card">
              {frame}
              <h2 className="dash-title poster-title" title={i.title}>{i.title}</h2>
              <span className="entry-tag wallpaper-tag">Wallpaper Engine</span>
            </a>
          ) : (
            <div key={i.id} className="wallpaper">
              <a href={view.href(i.id)} className="poster-card"
                onClick={e => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  view.open(i.id);
                }}>
                {frame}
                <h2 className="dash-title poster-title" title={i.title}>{i.title}</h2>
                <span className="dash-meta">{i.width} × {i.height}</span>
              </a>
              <DownloadLink item={i} compact />
            </div>
          );
        })}
      </MediaGrid>
      {view.index >= 0 && <Lightbox items={images} index={view.index} onIndex={view.show} onClose={view.close} />}
    </>
  );
}
