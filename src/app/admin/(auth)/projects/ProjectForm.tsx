"use client";
import { useState } from "react";
import type { Project } from "@prisma/client";
import { toast } from "sonner";
import { FieldWrap, Input, Select, SubmitButton, Textarea, ToggleField } from "@/components/admin/FormField";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { MarkdownEditor } from "@/components/admin/MarkdownEditor";
import { saveProject } from "@/lib/actions/projects";
import { PROJECT_STATUSES } from "@/lib/projects";

export function ProjectForm({ project, onSaved }: { project: Project | null; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const statuses = [...new Set([...PROJECT_STATUSES, project?.status ?? ""])].filter(Boolean);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const text = (name: string) => String(fd.get(name) ?? "");
    setSaving(true);
    try {
      const { error } = await saveProject(project?.id ?? null, {
        title: text("title"), tag: text("tag"), status: text("status"), url: text("url"), repoUrl: text("repoUrl"),
        tags: [...new Set(text("tags").split(",").map(t => t.trim()).filter(Boolean))],
        imageUrl: text("imageUrl"), description: text("description"), bodyMd: text("bodyMd"),
        hasPage: fd.get("hasPage") === "on", featured: fd.get("featured") === "on", visible: fd.get("visible") === "on",
      });
      if (error) { toast.error(error); return; }
      toast.success("Saved"); onSaved();
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit}>
      <FieldWrap label="Title"><Input name="title" aria-label="Title" defaultValue={project?.title} required maxLength={200} /></FieldWrap>
      <FieldWrap label="Description"><Textarea name="description" aria-label="Description" defaultValue={project?.description} maxLength={1000} style={{ minHeight: 80 }} /></FieldWrap>
      <div className="admin-pair">
        <FieldWrap label="Category"><Input name="tag" aria-label="Category" defaultValue={project?.tag} placeholder="Web" maxLength={60} /></FieldWrap>
        <FieldWrap label="Status">
          <Select name="status" aria-label="Status" defaultValue={project?.status ?? ""}>
            <option value="">None</option>
            {statuses.map(s => <option key={s}>{s}</option>)}
          </Select>
        </FieldWrap>
      </div>
      <FieldWrap label="Tech stack"><Input name="tags" aria-label="Tech stack" defaultValue={project?.tags.join(", ")} placeholder="Next.js, Prisma" /></FieldWrap>
      <FieldWrap label="Live link"><Input name="url" aria-label="Live link" defaultValue={project?.url === "#" ? "" : project?.url} placeholder="https://" inputMode="url" /></FieldWrap>
      <FieldWrap label="Repo link"><Input name="repoUrl" aria-label="Repo link" defaultValue={project?.repoUrl} placeholder="https://github.com/…" inputMode="url" /></FieldWrap>
      <FieldWrap label="Cover"><ImageUpload name="imageUrl" defaultValue={project?.imageUrl} /></FieldWrap>
      <ToggleField name="hasPage" label="Give it its own page" defaultChecked={!!project?.slug} />
      <MarkdownEditor name="bodyMd" label="Text for its page (Markdown)" defaultValue={project?.bodyMd} minHeight={180} />
      <ToggleField name="featured" label="Featured (comes first, with a large cover)" defaultChecked={project?.featured} />
      <ToggleField name="visible" label="Published" defaultChecked={project?.visible ?? true} />
      <SubmitButton loading={saving} />
    </form>
  );
}
