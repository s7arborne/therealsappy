"use client";
import { useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Thought } from "@prisma/client";
import { AdminTable } from "@/components/admin/AdminTable";
import { deleteThought, toggleThoughtPublished } from "@/lib/actions/thoughts";
import { formatDay } from "@/lib/dates";

export function ThoughtsClient({ thoughts }: { thoughts: Thought[] }) {
  const router = useRouter();
  const path = usePathname();
  const rows = useMemo(() => thoughts.map(t => ({ ...t, visible: t.published })), [thoughts]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Thoughts</h1>
        <Link href={`${path}/new`} className="admin-btn-primary">+ Write</Link>
      </div>

      <AdminTable data={rows}
        columns={[
          { key: "title", header: "Title", render: t => <span style={{ fontWeight: 600 }}>{t.title || <em>{t.bodyMd.slice(0, 50) || "Untitled"}…</em>}</span> },
          { key: "type", header: "Type", wide: true, render: t => (t.type === "journal" ? "Journal" : "Blog") },
          { key: "topic", header: "Topic", wide: true },
          { key: "published", header: "Status", render: t => <span style={{ color: t.published ? "var(--accent)" : "var(--muted)" }}>{t.published ? "Live" : "Draft"}</span> },
          { key: "publishedAt", header: "Date", wide: true, render: t => (t.publishedAt ? formatDay(t.publishedAt) : "—") },
        ]}
        searchKeys={["title", "topic", "type", "bodyMd"]}
        onEdit={t => router.push(`${path}/${t.id}`)}
        onDelete={async id => { await deleteThought(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { const problem = await toggleThoughtPublished(id, v); router.refresh(); return problem; }} />

    </div>
  );
}
