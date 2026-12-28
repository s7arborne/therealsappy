import type { LucideIcon } from "lucide-react";

/** Shown where a section has nothing published yet. */
export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="empty-state">
      <span className="dash-icon"><Icon size={16} strokeWidth={1.7} aria-hidden /></span>
      <p className="dash-title">{title}</p>
      {children && <p className="dash-sub">{children}</p>}
    </div>
  );
}
