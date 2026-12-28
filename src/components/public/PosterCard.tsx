import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

interface PosterCardProps {
  href: string;
  image: string;
  title: string;
  meta?: ReactNode;
}

/** A film poster at its native 2:3 shape, with the caption underneath. */
export function PosterCard({ href, image, title, meta }: PosterCardProps) {
  const inner = (
    <>
      <span className="poster-frame">
        <Image src={image} alt="" fill sizes="(max-width:620px) 50vw, (max-width:1100px) 33vw, 17vw" style={{ objectFit: "cover" }} />
      </span>
      <h3 className="dash-title poster-title" title={title}>{title}</h3>
      {meta && <span className="dash-meta">{meta}</span>}
    </>
  );
  return href.startsWith("/")
    ? <Link href={href} className="poster-card">{inner}</Link>
    : <a href={href} target="_blank" rel="noopener noreferrer" className="poster-card">{inner}</a>;
}
