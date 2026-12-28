"use client";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface LightboxItem { id: string; src: string; alt: string; width: number; height: number; blur?: string; caption?: ReactNode; }

interface LightboxProps {
  items: LightboxItem[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}

/**
 * Full-screen viewer on a native modal dialog, which keeps focus inside and closes on Escape.
 * Arrow keys and horizontal swipes move between items.
 */
export function Lightbox({ items, index, onIndex, onClose }: LightboxProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const item = items[index];

  // Layout effect, so the dialog closes while still in the page and focus returns to the opener.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  // Fetch the neighbours early so moving on feels instant.
  useEffect(() => {
    for (const near of [items[index + 1], items[index - 1]]) if (near) new Image().src = near.src;
  }, [items, index]);

  if (!item) return null;

  const go = (step: number) => {
    const next = index + step;
    if (next >= 0 && next < items.length) onIndex(next);
  };

  return (
    <dialog ref={ref} className="lightbox" aria-label={item.alt || "Image"}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onKeyDown={e => {
        if (e.key === "ArrowRight") go(1);
        else if (e.key === "ArrowLeft") go(-1);
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      onTouchStart={e => { touchX.current = e.touches.length === 1 ? e.touches[0].clientX : null; }}
      onTouchEnd={e => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}>
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized at upload */}
        <img key={item.id} src={item.src} alt={item.alt} width={item.width} height={item.height}
          style={item.blur ? { backgroundImage: `url(${item.blur})` } : undefined} />
        {item.caption && <figcaption>{item.caption}</figcaption>}
      </figure>
      <button type="button" className="lightbox-btn close" aria-label="Close" onClick={onClose}><X size={20} /></button>
      {index > 0 && <button type="button" className="lightbox-btn prev" aria-label="Previous" onClick={() => go(-1)}><ChevronLeft size={22} /></button>}
      {index < items.length - 1 && <button type="button" className="lightbox-btn next" aria-label="Next" onClick={() => go(1)}><ChevronRight size={22} /></button>}
    </dialog>
  );
}
