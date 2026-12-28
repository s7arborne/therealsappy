"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CaseStudy } from "@prisma/client";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { deleteCaseStudy, reorderCaseStudies, toggleCaseStudyVisible } from "@/lib/actions/portfolio";
import { CaseStudyForm } from "./CaseStudyForm";

export function CaseStudies({ studies, projects }: { studies: CaseStudy[]; projects: { id: string; title: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<CaseStudy | "new" | null>(null);
  const close = () => setOpen(null);

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <h2>Case studies</h2>
        <button type="button" className="admin-btn-primary" onClick={() => setOpen("new")}>+ Add Case Study</button>
      </div>
      <AdminTable data={studies}
        columns={[
          { key: "coverUrl", header: "", render: c => c.coverUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={c.coverUrl} alt="" className="admin-thumb" /> : null },
          { key: "title", header: "Title", render: c => <span style={{ fontWeight: 600 }}>{c.title}</span> },
          { key: "role", header: "Role", wide: true },
        ]}
        searchKeys={studies.length > 5 ? ["title", "role"] : undefined}
        onEdit={setOpen}
        onDelete={async id => { await deleteCaseStudy(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await toggleCaseStudyVisible(id, v); router.refresh(); }}
        onReorder={async ids => { await reorderCaseStudies(ids); router.refresh(); }} />
      <AdminDialog title={open === "new" ? "New Case Study" : "Edit Case Study"} open={!!open} onClose={close}>
        {open && <CaseStudyForm study={open === "new" ? null : open} projects={projects} onSaved={() => { close(); router.refresh(); }} />}
      </AdminDialog>
    </section>
  );
}
