"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Experience } from "@prisma/client";
import { toast } from "sonner";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { FieldWrap, Input, SubmitButton, Textarea, ToggleField } from "@/components/admin/FormField";
import { deleteExperience, saveExperience, toggleExperienceVisible } from "@/lib/actions/portfolio";
import { dayValue, formatMonth } from "@/lib/dates";

const monthProps = { type: "month", placeholder: "2026-05", pattern: "\\d{4}-\\d{2}" };

function ExperienceForm({ entry, onSaved }: { entry: Experience | null; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const text = (name: string) => String(fd.get(name) ?? "");
    setSaving(true);
    try {
      const { error } = await saveExperience(entry?.id ?? null, {
        title: text("title"), company: text("company"), url: text("url"), location: text("location"),
        startedAt: text("startedAt"), endedAt: text("endedAt"), description: text("description"), visible: fd.get("visible") === "on",
      });
      if (error) { toast.error(error); return; }
      toast.success("Saved"); onSaved();
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit}>
      <FieldWrap label="Role"><Input name="title" aria-label="Role" defaultValue={entry?.title} required maxLength={200} /></FieldWrap>
      <div className="admin-pair">
        <FieldWrap label="Company or place"><Input name="company" aria-label="Company or place" defaultValue={entry?.company} required maxLength={200} /></FieldWrap>
        <FieldWrap label="Location"><Input name="location" aria-label="Location" defaultValue={entry?.location} maxLength={200} /></FieldWrap>
        <FieldWrap label="From"><Input name="startedAt" aria-label="From" {...monthProps} defaultValue={dayValue(entry?.startedAt ?? null).slice(0, 7)} required /></FieldWrap>
        <FieldWrap label="To (empty if current)"><Input name="endedAt" aria-label="To" {...monthProps} defaultValue={dayValue(entry?.endedAt ?? null).slice(0, 7)} /></FieldWrap>
      </div>
      <FieldWrap label="Company link"><Input name="url" aria-label="Company link" type="url" defaultValue={entry?.url} placeholder="https://" /></FieldWrap>
      <FieldWrap label="What you did there"><Textarea name="description" aria-label="What you did there" defaultValue={entry?.description} maxLength={3000} /></FieldWrap>
      <ToggleField name="visible" label="Published" defaultChecked={entry?.visible ?? true} />
      <SubmitButton loading={saving} />
    </form>
  );
}

export function ExperienceList({ experience }: { experience: Experience[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<Experience | "new" | null>(null);
  const close = () => setOpen(null);

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <h2>Experience</h2>
        <button type="button" className="admin-btn-primary" onClick={() => setOpen("new")}>+ Add Experience</button>
      </div>
      <AdminTable data={experience}
        columns={[
          { key: "title", header: "Role", render: e => <><span style={{ fontWeight: 600 }}>{e.title}</span><span className="admin-note" style={{ display: "block" }}>{e.company}</span></> },
          { key: "startedAt", header: "When", wide: true, render: e => `${formatMonth(e.startedAt)} – ${e.endedAt ? formatMonth(e.endedAt) : "Present"}` },
        ]}
        onEdit={setOpen}
        onDelete={async id => { await deleteExperience(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await toggleExperienceVisible(id, v); router.refresh(); }} />
      <AdminDialog title={open === "new" ? "New Experience" : "Edit Experience"} open={!!open} onClose={close}>
        {open && <ExperienceForm entry={open === "new" ? null : open} onSaved={() => { close(); router.refresh(); }} />}
      </AdminDialog>
    </section>
  );
}
