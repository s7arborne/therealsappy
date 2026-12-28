"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Media, Wallpaper } from "@prisma/client";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { FieldWrap, Input, Select, SubmitButton, ToggleField } from "@/components/admin/FormField";
import { MultiUpload } from "@/components/admin/MultiUpload";
import {
  createWallpaper, deleteWallpaper, lookUpWorkshopItem, reorderWallpapers, saveEngineWallpaper, toggleWallpaperVisible, updateWallpaper,
} from "@/lib/actions/wallpapers";
import { stillImage, uploadImage } from "@/lib/upload-client";
import { UPLOAD_TYPES } from "@/lib/upload-limits";
import { workshopUrl } from "@/lib/workshop";

type Row = Wallpaper & { media: Media | null };

const titleFrom = (name: string) => name.replace(/\.\w+$/, "").replace(/[-_]+/g, " ").trim() || "Wallpaper";

export function WallpapersClient({ wallpapers }: { wallpapers: Row[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Row | "engine" | null>(null);
  const [device, setDevice] = useState("auto");
  const [publish, setPublish] = useState(true);
  const [pending, startTransition] = useTransition();
  const image = editing && editing !== "engine" && editing.kind === "image" ? editing : null;
  const close = () => setEditing(null);

  const saveImage = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!image) return;
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await updateWallpaper(image.id, {
          title: String(fd.get("title")), device: fd.get("device") === "phone" ? "phone" : "desktop", visible: fd.get("visible") === "on",
        });
        toast.success("Saved"); close(); router.refresh();
      } catch { toast.error("Failed to save"); }
    });
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Wallpapers</h1>
        <button type="button" onClick={() => setEditing("engine")} className="admin-btn-primary">+ Wallpaper Engine</button>
      </div>

      <MultiUpload
        onUploaded={(media, file) => createWallpaper({
          mediaId: media.id, title: titleFrom(file.name), visible: publish,
          device: device === "phone" || (device === "auto" && media.height > media.width) ? "phone" : "desktop",
        })}
        onFinished={() => router.refresh()} />
      <div className="admin-options">
        <label>For <Select value={device} onChange={e => setDevice(e.target.value)}>
          <option value="auto">Desktop or phone, by shape</option>
          <option value="desktop">Desktop</option>
          <option value="phone">Phone</option>
        </Select></label>
        <label><input type="checkbox" checked={publish} onChange={e => setPublish(e.target.checked)} /> Publish right away</label>
      </div>

      <AdminTable
        data={wallpapers}
        columns={[
          { key: "media", header: "", render: r => r.media && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.media.thumbUrl} alt="" loading="lazy" className="admin-thumb" />
          ) },
          { key: "title", header: "Title", render: r => <span style={{ fontWeight: 600 }}>{r.title}</span> },
          { key: "device", header: "For", render: r => (r.kind === "engine" ? "Wallpaper Engine" : r.device === "phone" ? "Phone" : "Desktop") },
          { key: "size", header: "Size", wide: true, render: r => (r.kind === "image" && r.media ? `${r.media.width} × ${r.media.height}` : "") },
        ]}
        searchKeys={["title", "device", "kind"]}
        onEdit={setEditing}
        onDelete={async id => { await deleteWallpaper(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await toggleWallpaperVisible(id, v); router.refresh(); }}
        onReorder={async ids => { await reorderWallpapers(ids); router.refresh(); }}
      />

      <AdminDialog title="Edit Wallpaper" open={!!image} onClose={close}>
        {image && (
          <form onSubmit={saveImage}>
            <FieldWrap label="Title"><Input name="title" defaultValue={image.title} required /></FieldWrap>
            <FieldWrap label="For">
              <Select name="device" defaultValue={image.device}><option value="desktop">Desktop</option><option value="phone">Phone</option></Select>
            </FieldWrap>
            <ToggleField name="visible" label="Published" defaultChecked={image.visible} />
            <SubmitButton loading={pending} />
          </form>
        )}
      </AdminDialog>

      <AdminDialog title={editing === "engine" ? "Add from Wallpaper Engine" : "Edit Wallpaper"} open={!!editing && !image} onClose={close}>
        <EngineForm item={editing === "engine" ? null : editing} onSaved={() => { close(); router.refresh(); }} />
      </AdminDialog>
    </div>
  );
}

function EngineForm({ item, onSaved }: { item: Row | null; onSaved: () => void }) {
  const [url, setUrl] = useState(item?.workshopId ? workshopUrl(item.workshopId) : "");
  const [title, setTitle] = useState(item?.title ?? "");
  const [media, setMedia] = useState<Media | null>(item?.media ?? null);
  const [preview, setPreview] = useState<File | null>(null); // uploaded on save, so closing leaves nothing behind
  const [previewSrc, setPreviewSrc] = useState(item?.media?.thumbUrl ?? "");
  const [busy, setBusy] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const choose = (file: File, src: string) => { setPreview(file); setPreviewSrc(src); setMedia(null); };

  const pick = async (file: File) => {
    try { choose(await stillImage(file), URL.createObjectURL(file)); }
    catch { toast.error("That file couldn't be read as an image."); }
  };

  const lookUp = async () => {
    setBusy("Looking up…");
    try {
      const found = await lookUpWorkshopItem(url);
      if ("error" in found) { toast.error(found.error); return; }
      setTitle(found.title);
      try {
        const res = await fetch(found.previewUrl);
        if (!res.ok) throw new Error();
        const still = await stillImage(await res.blob());
        choose(still, URL.createObjectURL(still));
      } catch { toast.error("Found the title, but not the preview. Choose an image yourself."); }
    } catch { toast.error("The lookup failed. You can fill in the details by hand."); }
    finally { setBusy(""); }
  };

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const visible = new FormData(e.currentTarget).get("visible") === "on";
    if (!media && !preview) { toast.error("Look up the item or choose a preview image first."); return; }
    setBusy("Saving…");
    try {
      const stored = media ?? await uploadImage(preview!);
      const { error } = await saveEngineWallpaper(item?.id ?? null, { url, title, mediaId: stored.id, visible });
      if (error) { toast.error(error); return; }
      toast.success("Saved");
      onSaved();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed to save"); }
    finally { setBusy(""); }
  };

  return (
    <form onSubmit={save}>
      <FieldWrap label="Steam Workshop address">
        <div style={{ display: "flex", gap: 8 }}>
          <Input value={url} onChange={e => setUrl(e.target.value)} type="url" required placeholder="https://steamcommunity.com/sharedfiles/filedetails/?id=…" aria-label="Steam Workshop address" />
          <button type="button" className="admin-btn-primary" disabled={!!busy || !url.trim()} onClick={lookUp} style={{ flex: "none" }}>Look up</button>
        </div>
      </FieldWrap>
      <FieldWrap label="Title"><Input value={title} onChange={e => setTitle(e.target.value)} required aria-label="Title" /></FieldWrap>
      <FieldWrap label="Preview (saved as a still image)">
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          {previewSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewSrc} alt="Preview" style={{ width: 128, aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 8 }} />
          )}
          <button type="button" className="admin-signout" style={{ width: "auto" }} onClick={() => fileRef.current?.click()}>Choose image</button>
          <input ref={fileRef} type="file" accept={UPLOAD_TYPES.join(",")} style={{ display: "none" }}
            onChange={e => { const f = e.target.files?.[0]; if (f) void pick(f); e.target.value = ""; }} />
        </div>
      </FieldWrap>
      <ToggleField name="visible" label="Published" defaultChecked={item?.visible ?? true} />
      <button type="submit" className="admin-btn-primary" disabled={!!busy} style={{ padding: "10px 24px", fontSize: 14 }}>{busy || "Save"}</button>
    </form>
  );
}
