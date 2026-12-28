"use client";
import { useState } from "react";
import type { Thought } from "@prisma/client";
import { toast } from "sonner";
import { FieldWrap, Input, Select, SubmitButton, ToggleField } from "@/components/admin/FormField";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { MarkdownEditor } from "@/components/admin/MarkdownEditor";
import { saveThought } from "@/lib/actions/thoughts";
import { dayValue, today } from "@/lib/dates";
import { slugify } from "@/lib/slug";

export function ThoughtForm({ thought, onSaved }: { thought: Thought | null; onSaved: () => void }) {
  const [type, setType] = useState(thought?.type === "journal" ? "journal" : "blog");
  const [title, setTitle] = useState(thought?.title ?? "");
  const [slug, setSlug] = useState<string | null>(thought?.slug ?? null); // null follows the title
  const [saving, setSaving] = useState(false);
  const journal = type === "journal";

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const { error } = await saveThought(thought?.id ?? null, {
        type: journal ? "journal" : "blog", title, slug: slug ?? "",
        topic: String(fd.get("topic")), imageUrl: String(fd.get("imageUrl") ?? ""), bodyMd: String(fd.get("bodyMd")),
        isNew: fd.get("isNew") === "on", published: fd.get("published") === "on", publishedAt: String(fd.get("publishedAt")),
      });
      if (error) { toast.error(error); return; }
      toast.success("Saved"); onSaved();
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit}>
      <div className="admin-pair">
        <FieldWrap label="Type">
          <Select aria-label="Type" value={type} onChange={e => setType(e.target.value)}>
            <option value="blog">Blog post</option>
            <option value="journal">Journal entry</option>
          </Select>
        </FieldWrap>
        <FieldWrap label="Date"><Input name="publishedAt" aria-label="Date" type="date" required defaultValue={dayValue(thought?.publishedAt ?? null) || today()} /></FieldWrap>
      </div>
      <FieldWrap label={journal ? "Title (optional)" : "Title"}>
        <Input aria-label="Title" value={title} onChange={e => setTitle(e.target.value)} required={!journal} maxLength={200} />
      </FieldWrap>
      <MarkdownEditor name="bodyMd" label="Text (Markdown)" defaultValue={thought?.bodyMd} minHeight={journal ? 160 : 300} />
      <FieldWrap label="Topic"><Input name="topic" aria-label="Topic" defaultValue={thought?.topic} placeholder="Craft, Tech, Life…" maxLength={60} /></FieldWrap>
      <FieldWrap label="Cover image"><ImageUpload name="imageUrl" defaultValue={thought?.imageUrl} /></FieldWrap>
      <FieldWrap label="Page address">
        <Input aria-label="Page address" value={slug ?? slugify(title)} onChange={e => setSlug(e.target.value)} placeholder="Made from the date" />
      </FieldWrap>
      {thought?.published && slug !== thought.slug && <p className="admin-note" role="status" style={{ marginBottom: 14 }}>Links to the old address will stop working.</p>}
      <ToggleField name="isNew" label="Mark as New" defaultChecked={thought?.isNew} />
      <ToggleField name="published" label="Published" defaultChecked={thought?.published} />
      <SubmitButton loading={saving} />
    </form>
  );
}
