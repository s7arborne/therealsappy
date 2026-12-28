"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Project } from "@prisma/client";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { deleteProject, reorderProjects, toggleProjectVisible } from "@/lib/actions/projects";
import { projectHref } from "@/lib/projects";
import { ProjectForm } from "./ProjectForm";

export function ProjectsClient({ projects }: { projects: Project[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<Project | "new" | null>(null);
  const close = () => setOpen(null);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Projects</h1>
        <button type="button" onClick={() => setOpen("new")} className="admin-btn-primary">+ Add Project</button>
      </div>

      <AdminTable data={projects}
        columns={[
          { key: "imageUrl", header: "", render: p => p.imageUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={p.imageUrl} alt="" className="admin-thumb" /> : null },
          { key: "title", header: "Title", render: p => <><span style={{ fontWeight: 600 }}>{p.title}</span>{p.featured && <span className="admin-note"> · Featured</span>}</> },
          { key: "tag", header: "Category", wide: true },
          { key: "status", header: "Status", wide: true },
          { key: "url", header: "Link", wide: true, render: p => {
            const href = projectHref(p);
            return href ? <a href={href} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)" }}>Open</a> : "None";
          } },
        ]}
        searchKeys={["title", "tag", "status"]} searchText={p => p.tags.join(" ")}
        onEdit={setOpen}
        onDelete={async id => { await deleteProject(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await toggleProjectVisible(id, v); router.refresh(); }}
        onReorder={async ids => { await reorderProjects(ids); router.refresh(); }} />

      <AdminDialog title={open === "new" ? "New Project" : "Edit Project"} open={!!open} onClose={close}>
        {open && <ProjectForm project={open === "new" ? null : open} onSaved={() => { close(); router.refresh(); }} />}
      </AdminDialog>
    </div>
  );
}
