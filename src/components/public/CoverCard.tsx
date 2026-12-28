import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { isAllowedImage } from "@/lib/image-hosts";
import { RemoteArt } from "./RemoteArt";

interface CoverCardProps {
  href: string;
  image?: string;
  icon: LucideIcon; // shown when there is no image
  title: string;
  meta?: ReactNode;
}

/** A square cover with its caption underneath, for playlists and albums. */
export function CoverCard({ href, image, icon: Icon, title, meta }: CoverCardProps) {
  const inner = (
    <>
      <span className={`poster-frame square${image && !isAllowedImage(image) ? " remote" : ""}`}>
        {image && !isAllowedImage(image) ? <RemoteArt src={image} fallback={<Icon size={16} strokeWidth={1.7} aria-hidden />} />
          : image ? <Image src={image} alt="" fill sizes="(max-width:620px) 50vw, 25vw" style={{ objectFit: "cover" }} />
          : <span className="poster-fallback"><span className="dash-icon"><Icon size={16} strokeWidth={1.7} aria-hidden /></span></span>}
      </span>
      <h3 className="dash-title poster-title" title={title}>{title}</h3>
      {meta && <span className="dash-meta">{meta}</span>}
    </>
  );
  return href.startsWith("/")
    ? <Link href={href} className="poster-card">{inner}</Link>
    : <a href={href} target="_blank" rel="noopener noreferrer" className="poster-card">{inner}</a>;
}
