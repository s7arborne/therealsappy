import type { CSSProperties, ReactNode } from "react";

/** A grid that fits as many columns of at least `min` pixels as the space allows. */
export function MediaGrid({ min = 180, children }: { min?: number; children: ReactNode }) {
  return <div className="media-grid" style={{ "--media-min": `${min}px` } as CSSProperties}>{children}</div>;
}
