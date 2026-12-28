"use client";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";
import { previewMarkdown } from "@/lib/actions/markdown";
import { uploadImage } from "@/lib/upload-client";
import { UPLOAD_TYPES } from "@/lib/upload-limits";
import { Textarea } from "./FormField";

const ALT = "describe this image";

/** A Markdown field with a preview. Images can be picked, pasted or dropped in. */
export function MarkdownEditor({ name, label, defaultValue = "", minHeight = 260 }: { name: string; label: string; defaultValue?: string; minHeight?: number }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [percent, setPercent] = useState<number | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  /** Swaps `from` for `to` where it is now, since typing can go on during an upload. */
  const swap = (from: string, to: string) => {
    const el = field.current;
    const at = el?.value.indexOf(from) ?? -1;
    if (!el || at < 0) return;
    el.setRangeText(to, at, at + from.length, "preserve");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    const alt = to.indexOf(ALT);
    if (alt >= 0) { el.focus(); el.setSelectionRange(at + alt, at + alt + ALT.length); }
  };

  const addImages = async (files: File[]) => {
    const el = field.current;
    if (!el || percent !== null || !files.length) return;
    // Blocks saving until the picture is in the text.
    el.setCustomValidity("Wait for the image to finish uploading.");
    setPercent(0);
    for (const file of files) {
      const marker = `![Uploading ${file.name.replace(/[[\]]/g, "")}…]()`;
      const before = el.value.slice(0, el.selectionStart);
      const gap = !before || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
      el.setRangeText(`${gap}${marker}\n\n`, el.selectionStart, el.selectionEnd, "end");
      try {
        const media = await uploadImage(file, setPercent);
        swap(marker, `![${ALT}](${media.displayUrl})`);
      } catch (e) {
        swap(marker, "");
        toast.error(e instanceof Error ? e.message : "Upload failed");
      }
    }
    setPercent(null);
    el.setCustomValidity("");
  };

  const togglePreview = async () => {
    if (preview !== null) { setPreview(null); return; }
    try { setPreview(await previewMarkdown(field.current?.value ?? "")); }
    catch { toast.error("The preview failed."); }
  };

  const imagesFrom = (data: DataTransfer) => [...data.files].filter(f => f.type.startsWith("image/"));

  return (
    <div style={{ marginBottom: 16 }}>
      <div className="md-bar">
        <span>{label}</span>
        <span className="md-tools">
          <button type="button" onClick={() => picker.current?.click()} disabled={percent !== null || preview !== null}>
            <ImagePlus size={14} aria-hidden /> {percent === null ? "Add image" : `Uploading ${percent}%`}
          </button>
          <button type="button" onClick={togglePreview} disabled={percent !== null} aria-pressed={preview !== null}>{preview === null ? "Preview" : "Edit"}</button>
        </span>
      </div>
      <input ref={picker} type="file" accept={UPLOAD_TYPES.join(",")} multiple style={{ display: "none" }}
        onInput={e => e.stopPropagation()}
        onChange={e => { const files = [...(e.target.files ?? [])]; e.target.value = ""; void addImages(files); }} />
      <div hidden={preview !== null}>
        <Textarea ref={field} name={name} aria-label={label} defaultValue={defaultValue} style={{ minHeight }}
          onPaste={e => { const files = imagesFrom(e.clipboardData); if (files.length) { e.preventDefault(); void addImages(files); } }}
          onDragOver={e => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }}
          onDrop={e => { const files = imagesFrom(e.dataTransfer); if (files.length) { e.preventDefault(); void addImages(files); } }} />
      </div>
      {preview !== null && (preview
        ? <div className="prose-content md-preview" style={{ minHeight }} dangerouslySetInnerHTML={{ __html: preview }} />
        : <p className="admin-note md-preview" style={{ minHeight }}>Nothing to preview yet.</p>)}
    </div>
  );
}
