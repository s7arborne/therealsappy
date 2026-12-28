"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PortfolioProfile } from "@prisma/client";
import { toast } from "sonner";
import { SubmitButton } from "@/components/admin/FormField";
import { MarkdownEditor } from "@/components/admin/MarkdownEditor";
import { useUnsavedChanges } from "@/components/admin/useUnsavedChanges";
import { saveProfile } from "@/lib/actions/portfolio";
import { uploadPdf } from "@/lib/upload-client";

export function ProfileForm({ profile }: { profile: PortfolioProfile | null }) {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const [resumeUrl, setResumeUrl] = useState(profile?.resumeUrl ?? "");
  const [percent, setPercent] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const { markDirty, markSaved } = useUnsavedChanges();

  const upload = async (file: File) => {
    setPercent(0);
    try { setResumeUrl(await uploadPdf(file, setPercent)); markDirty(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); }
    finally { setPercent(null); }
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await saveProfile({ introMd: String(new FormData(e.currentTarget).get("introMd")), resumeUrl });
      if (error) { toast.error(error); return; }
      markSaved(); toast.success("Saved"); router.refresh();
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  return (
    <section className="admin-section">
      <div className="admin-section-head"><h2>Intro and résumé</h2></div>
      <form onSubmit={submit} onInput={markDirty}>
        <MarkdownEditor name="introMd" label="Short intro (Markdown)" defaultValue={profile?.introMd} minHeight={120} />
        <p className="admin-note" style={{ marginBottom: 6 }}>Résumé (PDF)</p>
        <input ref={picker} type="file" accept="application/pdf" style={{ display: "none" }} onInput={e => e.stopPropagation()}
          onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }} />
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          {resumeUrl && <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="admin-btn-plain">View</a>}
          <button type="button" className="admin-btn-plain" disabled={percent !== null} onClick={() => picker.current?.click()}>
            {percent !== null ? `Uploading ${percent}%` : resumeUrl ? "Replace" : "Upload PDF"}
          </button>
          {resumeUrl && percent === null && <button type="button" className="admin-btn-plain" onClick={() => { setResumeUrl(""); markDirty(); }}>Remove</button>}
        </div>
        <p className="admin-note" style={{ margin: "8px 0 20px" }}>Anyone can download it, so leave out your home address and phone number.</p>
        <SubmitButton loading={saving || percent !== null} />
      </form>
    </section>
  );
}
