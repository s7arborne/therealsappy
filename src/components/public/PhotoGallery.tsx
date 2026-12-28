"use client";
import type { CSSProperties } from "react";
import { Lightbox, type LightboxItem } from "./Lightbox";
import { useLightboxParam } from "./useLightboxParam";

export interface GalleryPhoto extends LightboxItem { thumb: string; }

/** Rows of photos at their own shape. Sizes come from the stored dimensions, so nothing moves while loading. */
export function PhotoGallery({ photos }: { photos: GalleryPhoto[] }) {
  const view = useLightboxParam("photo", photos.map(p => p.id));

  return (
    <>
      <div className="photo-rows">
        {photos.map(p => (
          <a key={p.id} href={view.href(p.id)} className="photo-tile"
            style={{ "--ratio": p.width / p.height, backgroundImage: p.blur ? `url(${p.blur})` : undefined } as CSSProperties}
            onClick={e => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              view.open(p.id);
            }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized at upload */}
            <img src={p.thumb} alt={p.alt} width={p.width} height={p.height} loading="lazy" decoding="async" />
          </a>
        ))}
      </div>
      {view.index >= 0 && <Lightbox items={photos} index={view.index} onIndex={view.show} onClose={view.close} />}
    </>
  );
}
