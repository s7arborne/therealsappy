"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AppItem } from "@prisma/client";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { deleteApp, reorderApps, toggleAppVisible } from "@/lib/actions/apps";
import { DEVICES } from "@/lib/apps";
import { AppForm } from "./AppForm";

export function AppsClient({ apps }: { apps: AppItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<AppItem | "new" | null>(null);
  const close = () => setOpen(null);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Apps</h1>
        <button type="button" className="admin-btn-primary" onClick={() => setOpen("new")}>+ Add App</button>
      </div>

      <AdminTable data={apps}
        columns={[
          { key: "iconUrl", header: "", render: a => a.iconUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={a.iconUrl} alt="" loading="lazy" className="admin-thumb square" /> : null },
          { key: "name", header: "App", render: a => (
            <><span style={{ fontWeight: 600 }}>{a.name}</span>{a.dailyDriver && <span className="admin-note"> · Daily driver</span>}</>
          ) },
          { key: "category", header: "Category", wide: true },
          { key: "devices", header: "On", wide: true, render: a => DEVICES.filter(d => a.devices.includes(d.key)).map(d => d.label).join(", ") },
        ]}
        searchKeys={["name", "category", "reason"]}
        onEdit={setOpen}
        onDelete={async id => { await deleteApp(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await toggleAppVisible(id, v); router.refresh(); }}
        onReorder={async ids => { await reorderApps(ids); router.refresh(); }} />

      <AdminDialog title={open === "new" ? "New App" : "Edit App"} open={!!open} onClose={close}>
        {open && <AppForm app={open === "new" ? null : open} categories={[...new Set(apps.map(a => a.category).filter(Boolean))]}
          onSaved={() => { close(); router.refresh(); }} />}
      </AdminDialog>
    </div>
  );
}
