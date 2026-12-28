"use client";
import { useEffect, useRef, useState } from "react";
import { Check, RotateCcw, Upload, X } from "lucide-react";
import type { Media } from "@prisma/client";
import { uploadImage } from "@/lib/upload-client";
import { UPLOAD_TYPES } from "@/lib/upload-limits";
import { useUnsavedChanges } from "./useUnsavedChanges";

interface Item {
  id: number;
  file: File;
  status: "waiting" | "working" | "done" | "error";
  percent: number;
  error?: string;
  media?: Media; // kept if only the last step failed, so a retry doesn't upload twice
}

interface MultiUploadProps {
  /** Saves the item once its files are stored. */
  onUploaded: (media: Media, file: File) => Promise<void>;
  /** Called when the whole queue has finished. */
  onFinished: () => void;
  /** Told when uploading starts and stops, so a form can wait for it. */
  onBusy?: (busy: boolean) => void;
}

/** Takes many images at once by drop or file picker, with progress and retry for each. */
export function MultiUpload({ onUploaded, onFinished, onBusy }: MultiUploadProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [over, setOver] = useState(false);
  const nextId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const callbacks = useRef({ onUploaded, onFinished, onBusy });
  const { markDirty, markSaved } = useUnsavedChanges();

  useEffect(() => { callbacks.current = { onUploaded, onFinished, onBusy }; });

  const patch = (id: number, change: Partial<Item>) =>
    setItems(list => list.map(i => (i.id === id ? { ...i, ...change } : i)));

  const working = items.some(i => i.status === "working");
  const next = working ? undefined : items.find(i => i.status === "waiting");
  const busy = working || !!next;

  // One picture at a time keeps memory low on phones. Its three sizes still upload together.
  useEffect(() => {
    if (!next) return;
    const { id, file } = next;
    (async () => {
      patch(id, { status: "working", percent: 0, error: undefined });
      try {
        const media = next.media ?? await uploadImage(file, percent => patch(id, { percent }));
        patch(id, { media });
        await callbacks.current.onUploaded(media, file);
        patch(id, { status: "done", percent: 100 });
      } catch (e) {
        patch(id, { status: "error", error: e instanceof Error ? e.message : "Upload failed" });
      }
    })();
  }, [next]);

  const wasBusy = useRef(false);
  useEffect(() => {
    if (busy !== wasBusy.current) callbacks.current.onBusy?.(busy);
    if (busy) markDirty();
    else if (wasBusy.current) { markSaved(); callbacks.current.onFinished(); }
    wasBusy.current = busy;
  }, [busy, markDirty, markSaved]);

  const add = (files: FileList) => {
    const added = [...files].map(file => ({ id: nextId.current++, file, status: "waiting" as const, percent: 0 }));
    setItems(list => [...list.filter(i => i.status !== "done"), ...added]);
  };

  return (
    <div>
      <button type="button" className={`admin-drop${over ? " over" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
        <Upload size={20} aria-hidden />
        <span>Drop images here, or tap to choose</span>
      </button>
      <input ref={inputRef} type="file" multiple accept={UPLOAD_TYPES.join(",")} style={{ display: "none" }}
        onChange={e => { if (e.target.files) add(e.target.files); e.target.value = ""; }} />

      {items.length > 0 && (
        <ul className="admin-uploads" aria-live="polite">
          {items.map(i => (
            <li key={i.id}>
              <span className="name">{i.file.name}</span>
              {i.status === "error" ? (
                <>
                  <span className="problem">{i.error}</span>
                  <button type="button" className="admin-icon-btn" aria-label={`Retry ${i.file.name}`}
                    onClick={() => patch(i.id, { status: "waiting" })}><RotateCcw size={15} /></button>
                  <button type="button" className="admin-icon-btn" aria-label={`Dismiss ${i.file.name}`}
                    onClick={() => setItems(list => list.filter(x => x.id !== i.id))}><X size={15} /></button>
                </>
              ) : i.status === "done" ? <Check size={16} aria-label="Uploaded" />
                : i.status === "waiting" ? <span>Waiting</span>
                : <><progress max={100} value={i.percent} aria-label={`Uploading ${i.file.name}`} /><span>{i.percent}%</span></>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
