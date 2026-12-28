"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AdminDock } from "./AdminDock";
import { AdminNav } from "./AdminNav";

/** Admin sidebar and content. On a phone the sidebar folds into a menu button. */
export function AdminFrame({ basePath, footer, children }: { basePath: string; footer: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname; // following a link closes the menu

  return (
    <div className="admin-frame">
      <aside className={`admin-sidebar${open ? " open" : ""}`}>
        <div className="admin-brand">
          <span>Admin</span>
          <button type="button" className="admin-icon-btn admin-menu-btn" aria-label="Toggle menu" aria-expanded={open}
            onClick={() => setOpenOn(open ? null : pathname)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        <div className="admin-sidebar-body">
          <AdminNav basePath={basePath} />
          {footer}
        </div>
      </aside>
      <main className="admin-main">{children}</main>
      <AdminDock basePath={basePath} />
    </div>
  );
}
