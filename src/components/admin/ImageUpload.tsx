"use client";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImageIcon } from "lucide-react";
import { uploadImage } from "@/lib/upload-client";
import { UPLOAD_TYPES } from "@/lib/upload-limits";
import { ImageCropper } from "./ImageCropper";

interface ImageUploadProps {
  name: string;
  defaultValue?: string;
}

// File types that don't make sense to rasterize through the canvas cropper.
// HEIC goes straight through too, so the uploader can explain why it won't work.
const SKIP_CROP = /^image\/(gif|hei[cf])$|^$/;

// Uploads an image from the browser to Vercel Blob and keeps the resulting
// public URL in a hidden input so it submits with the form.
export function ImageUpload({ name, defaultValue = "" }: ImageUploadProps) {
  const [url, setUrl] = useState(defaultValue);
  const [uploading, setUploading] = useState(false);
  const [percent, setPercent] = useState(0);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const valueRef = useRef<HTMLInputElement>(null);

  // Setting a hidden field fires no event, so tell the form it changed.
  const change = (value: string) => {
    setUrl(value);
    valueRef.current?.dispatchEvent(new Event("input", { bubbles: true }));
  };

  // Decide whether the picked file goes straight to upload or through the cropper.
  const pickFile = (file: File) => {
    if (SKIP_CROP.test(file.type)) upload(file);
    else setCropFile(file);
  };

  const upload = async (file: File) => {
    setUploading(true);
    setPercent(0);
    try {
      const media = await uploadImage(file, setPercent);
      change(media.displayUrl);
      toast.success("Image uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleCropped = (blob: Blob) => {
    const ext = blob.type === "image/png" ? "png" : "jpg";
    const base = (cropFile?.name ?? "image").replace(/\.\w+$/, "");
    const file = new File([blob], `${base}.${ext}`, { type: blob.type });
    setCropFile(null);
    upload(file);
  };

  return (
    <div>
      <input ref={valueRef} type="hidden" name={name} value={url} />
      <input
        ref={inputRef}
        type="file"
        accept={UPLOAD_TYPES.join(",")}
        onChange={e => { const f = e.target.files?.[0]; if (inputRef.current) inputRef.current.value = ""; if (f) pickFile(f); }}
        style={{ display: "none" }}
      />
      {cropFile && (
        <ImageCropper file={cropFile} onCancel={() => setCropFile(null)} onCropped={handleCropped} />
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="preview" style={{ width: 64, height: 64, borderRadius: 10, objectFit: "cover", border: "1px solid var(--glass-bd)", background: "var(--glass)" }} />
        ) : (
          <div style={{ width: 64, height: 64, borderRadius: 10, border: "1px dashed var(--glass-bd)", background: "var(--glass)", display: "grid", placeItems: "center", color: "var(--muted)" }}><ImageIcon size={20} strokeWidth={1.7} aria-hidden /></div>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
            style={{ padding: "8px 16px", borderRadius: 9, background: "var(--glass)", border: "1px solid var(--glass-bd)", color: "var(--fg)", fontSize: 13, cursor: uploading ? "wait" : "pointer" }}>
            {uploading ? `Uploading ${percent}%` : url ? "Replace" : "Upload image"}
          </button>
          {url && !uploading && (
            <button type="button" onClick={() => change("")}
              style={{ padding: "8px 16px", borderRadius: 9, background: "none", border: "1px solid var(--glass-bd)", color: "var(--muted)", fontSize: 13, cursor: "pointer" }}>
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
