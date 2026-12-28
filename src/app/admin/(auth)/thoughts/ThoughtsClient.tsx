"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Thought } from "@prisma/client";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { deleteThought, toggleThoughtPublished } from "@/lib/actions/thoughts";
import { formatDay } from "@/lib/dates";
import { ThoughtForm } from "./ThoughtForm";

export function ThoughtsClient({ thoughts }: { thoughts: Thought[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<Thought | "new" | null>(null);
  const close = () => setOpen(null);
  const rows = useMemo(() => thoughts.map(t => ({ ...t, visible: t.published })), [thoughts]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Thoughts</h1>
        <button type="button" onClick={() => setOpen("new")} className="admin-btn-primary">+ New Thought</button>
      </div>

      <AdminTable data={rows}
        columns={[
          { key: "title", header: "Title", render: t => <span style={{ fontWeight: 600 }}>{t.title || <em>{t.bodyMd.slice(0, 50)}…</em>}</span> },
          { key: "type", header: "Type", wide: true, render: t => (t.type === "journal" ? "Journal" : "Blog") },
          { key: "topic", header: "Topic", wide: true },
          { key: "published", header: "Status", render: t => <span style={{ color: t.published ? "var(--accent)" : "var(--muted)" }}>{t.published ? "Live" : "Draft"}</span> },
          { key: "publishedAt", header: "Date", wide: true, render: t => (t.publishedAt ? formatDay(t.publishedAt) : "—") },
        ]}
        searchKeys={["title", "topic", "type", "bodyMd"]}
        onEdit={setOpen}
        onDelete={async id => { await deleteThought(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await toggleThoughtPublished(id, v); router.refresh(); }} />

      <AdminDialog title={open === "new" ? "New Thought" : "Edit Thought"} open={!!open} onClose={close}>
        {open && <ThoughtForm thought={open === "new" ? null : open} onSaved={() => { close(); router.refresh(); }} />}
      </AdminDialog>
    </div>
  );
}
