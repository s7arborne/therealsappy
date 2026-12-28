import Link from "next/link";
import type { ReactNode } from "react";

interface SectionEntryProps {
  meta?: string;       // left gutter (date / status / category)
  title: ReactNode;
  description?: ReactNode;
  tag?: string;        // small chip beside the title
  href?: string;
  footer?: ReactNode;  // small line under the text
  heading?: "h2" | "h3"; // h2 when the list sits right under the page title
  thumb?: ReactNode;   // optional leading visual (e.g. game cover)
}

export function SectionEntry({ meta, title, description, tag, href, thumb, footer, heading: Heading = "h3" }: SectionEntryProps) {
  const card = (
    <div className="entry-card">
      <div className="entry-body">
        {thumb && <div className="entry-thumb">{thumb}</div>}
        <div className="entry-content">
          <div className="entry-head">
            <Heading className="entry-title">{title}</Heading>
            {tag && <span className="entry-tag">{tag}</span>}
          </div>
          {description && <p className="entry-desc">{description}</p>}
          {footer}
        </div>
      </div>
    </div>
  );

  return (
    <div className="entry">
      <div className="entry-meta">{meta}</div>
      {href ? (
        href.startsWith("/") ? (
          <Link href={href} className="entry-link">{card}</Link>
        ) : (
          <a href={href} target="_blank" rel="noopener noreferrer" className="entry-link">{card}</a>
        )
      ) : card}
    </div>
  );
}
