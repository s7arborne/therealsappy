"use client";
import { useRouter } from "next/navigation";
import { AdminTable } from "@/components/admin/AdminTable";
import { saveHomeSections } from "@/lib/actions/home";
import type { HomeKey } from "@/lib/home";

interface Row { id: HomeKey; label: string; shows: string; visible: boolean; empty: boolean; }

export function HomeClient({ sections }: { sections: Row[] }) {
  const router = useRouter();
  const save = async (rows: Row[]) => {
    await saveHomeSections(rows.map(r => ({ key: r.id, visible: r.visible })));
    router.refresh();
  };

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 10 }}>Homepage</h1>
      <p className="admin-note" style={{ marginBottom: 28 }}>The greeting always comes first. Sections with nothing in them stay off the page.</p>
      <AdminTable data={sections}
        columns={[
          { key: "label", header: "Section", render: s => <span style={{ fontWeight: 600 }}>{s.label}</span> },
          { key: "shows", header: "Shows", wide: true, render: s => <span className="admin-note">{s.shows}</span> },
          { key: "empty", header: "", render: s => (s.empty ? <span className="admin-note">Empty</span> : null) },
        ]}
        onToggleVisible={(id, visible) => save(sections.map(s => (s.id === id ? { ...s, visible } : s)))}
        onReorder={ids => save(ids.map(id => sections.find(s => s.id === id)!))} />
    </div>
  );
}
