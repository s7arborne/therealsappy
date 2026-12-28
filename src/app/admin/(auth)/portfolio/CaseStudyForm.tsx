"use client";
import { useRef, useState } from "react";
import type { CaseStudy } from "@prisma/client";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { toast } from "sonner";
import { FieldWrap, Input, Select, SubmitButton, ToggleField } from "@/components/admin/FormField";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { MarkdownEditor } from "@/components/admin/MarkdownEditor";
import { MultiUpload } from "@/components/admin/MultiUpload";
import { saveCaseStudy } from "@/lib/actions/portfolio";

interface Props { study: CaseStudy | null; projects: { id: string; title: string }[]; onSaved: () => void; }

export function CaseStudyForm({ study, projects, onSaved }: Props) {
  const [images, setImages] = useState(study?.images ?? []);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  // Buttons fire no input event, so tell the dialog there is something to save.
  const change = (update: (list: string[]) => string[]) => {
    setImages(update);
    form.current?.dispatchEvent(new Event("input", { bubbles: true }));
  };

  const move = (from: number, to: number) => change(list => {
    const next = [...list];
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
  });

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const text = (name: string) => String(fd.get(name) ?? "");
    setSaving(true);
    try {
      const { error } = await saveCaseStudy(study?.id ?? null, {
        title: text("title"), role: text("role"), problemMd: text("problemMd"), workMd: text("workMd"), outcomeMd: text("outcomeMd"),
        coverUrl: text("coverUrl"), images, projectId: text("projectId"), visible: fd.get("visible") === "on",
      });
      if (error) { toast.error(error); return; }
      toast.success("Saved"); onSaved();
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  return (
    <form ref={form} onSubmit={submit}>
      <FieldWrap label="Title"><Input name="title" aria-label="Title" defaultValue={study?.title} required maxLength={200} /></FieldWrap>
      <FieldWrap label="Your role"><Input name="role" aria-label="Your role" defaultValue={study?.role} maxLength={200} /></FieldWrap>
      <MarkdownEditor name="problemMd" label="The problem" defaultValue={study?.problemMd} minHeight={110} />
      <MarkdownEditor name="workMd" label="What you did" defaultValue={study?.workMd} minHeight={150} />
      <MarkdownEditor name="outcomeMd" label="Outcome" defaultValue={study?.outcomeMd} minHeight={110} />
      <FieldWrap label="Related project">
        <Select name="projectId" aria-label="Related project" defaultValue={study?.projectId ?? ""}>
          <option value="">None</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
        </Select>
      </FieldWrap>
      <FieldWrap label="Cover"><ImageUpload name="coverUrl" defaultValue={study?.coverUrl} /></FieldWrap>
      <div style={{ marginBottom: 16 }}>
        <p className="admin-note" style={{ marginBottom: 6 }}>Images</p>
        {images.length > 0 && (
          <ul className="admin-shots">
            {images.map((url, i) => (
              <li key={url}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`Image ${i + 1}`} loading="lazy" />
                <span>
                  <button type="button" className="admin-icon-btn" aria-label={`Move image ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowLeft size={14} /></button>
                  <button type="button" className="admin-icon-btn" aria-label={`Move image ${i + 1} later`} disabled={i === images.length - 1} onClick={() => move(i, i + 1)}><ArrowRight size={14} /></button>
                  <button type="button" className="admin-icon-btn danger" aria-label={`Remove image ${i + 1}`} onClick={() => change(list => list.filter(u => u !== url))}><X size={14} /></button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <MultiUpload onUploaded={async media => change(list => [...list, media.displayUrl])} onFinished={() => {}} onBusy={setUploading} />
      </div>
      <ToggleField name="visible" label="Published" defaultChecked={study?.visible} />
      <SubmitButton loading={saving || uploading} />
    </form>
  );
}
