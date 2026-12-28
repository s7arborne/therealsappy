"use client";
import { useCallback, useState, type ReactNode } from "react";
import { Music } from "lucide-react";

/** Artwork shown untouched from the service's own servers, with an icon once its address stops working. */
export function RemoteArt({ src, size, fallback }: { src: string; size?: number; fallback?: ReactNode }) {
  const [failed, setFailed] = useState("");
  // A picture can fail before the page is interactive, when onError isn't listening yet.
  const check = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && !img.naturalWidth) setFailed(img.src);
  }, []);

  if (!src || failed === src) return <span className="art-fallback">{fallback ?? <Music size={16} strokeWidth={1.7} aria-hidden />}</span>;
  // eslint-disable-next-line @next/next/no-img-element -- resizing would alter and copy the artwork
  return <img ref={check} src={src} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setFailed(src)} />;
}
