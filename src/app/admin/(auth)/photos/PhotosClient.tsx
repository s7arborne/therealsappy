"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { toast } from "sonner";
import type { Album, Media, Photo } from "@prisma/client";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { FieldWrap, Input, Select, SubmitButton, Textarea, ToggleField } from "@/components/admin/FormField";
import { MultiUpload } from "@/components/admin/MultiUpload";
import {
  createPhoto, deleteAlbum, deletePhotos, reorderAlbums, reorderPhotos, saveAlbum, toggleAlbumVisible, updatePhoto, updatePhotos,
} from "@/lib/actions/photos";
import { dayValue, formatDay } from "@/lib/dates";
import { readCaptureDay } from "@/lib/exif";

type PhotoRow = Photo & { media: Media; album: Album | null };
type AlbumRow = Album & { _count: { photos: number } };

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function PhotosClient({ photos, albums }: { photos: PhotoRow[]; albums: AlbumRow[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<PhotoRow | null>(null);
  const [album, setAlbum] = useState<AlbumRow | "new" | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [target, setTarget] = useState("");
  const [publish, setPublish] = useState(true);
  const [keepDate, setKeepDate] = useState(true);
  const [pending, startTransition] = useTransition();

  const run = (work: () => Promise<unknown>, done: string, after?: () => void) => startTransition(async () => {
    try { await work(); toast.success(done); after?.(); router.refresh(); }
    catch { toast.error("That didn't work. Please try again."); }
  });

  const albumOptions = (
    <>
      <option value="">No album</option>
      {albums.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
    </>
  );

  const savePhoto = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    const text = (k: string) => String(fd.get(k) ?? "");
    run(() => updatePhoto(editing.id, {
      caption: text("caption"), alt: text("alt"), location: text("location"), takenAt: text("takenAt"),
      albumId: text("albumId") || null, featured: fd.get("featured") === "on", visible: fd.get("visible") === "on",
    }), "Saved", () => setEditing(null));
  };

  const submitAlbum = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") ?? "");
    startTransition(async () => {
      try {
        const { error } = await saveAlbum(album && album !== "new" ? album.id : null, {
          title, slug: String(fd.get("slug") ?? "").trim() || slugify(title), visible: fd.get("visible") === "on",
        });
        if (error) { toast.error(error); return; }
        toast.success("Saved"); setAlbum(null); router.refresh();
      } catch { toast.error("Failed to save"); }
    });
  };

  const bulk = (change: Parameters<typeof updatePhotos>[1], done: string) =>
    run(() => updatePhotos(selected, change), done, () => setSelected([]));

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24 }}>Photos</h1>

      <MultiUpload
        onUploaded={async (media, file) => {
          const takenAt = keepDate ? readCaptureDay(await file.slice(0, 256 * 1024).arrayBuffer()) ?? "" : "";
          await createPhoto({ mediaId: media.id, albumId: target || null, takenAt, visible: publish });
        }}
        onFinished={() => router.refresh()} />
      <div className="admin-options">
        <label>Add to <Select value={target} onChange={e => setTarget(e.target.value)}>{albumOptions}</Select></label>
        <label><input type="checkbox" checked={publish} onChange={e => setPublish(e.target.checked)} /> Publish right away</label>
        <label><input type="checkbox" checked={keepDate} onChange={e => setKeepDate(e.target.checked)} /> Keep the date taken</label>
        <p>Location and other camera data are removed before upload.</p>
      </div>

      {selected.length > 0 && (
        <div className="admin-bulk" role="group" aria-label="Change selected photos">
          <strong>{selected.length} selected</strong>
          <Select aria-label="Move to album" value="" disabled={pending}
            onChange={e => bulk({ albumId: e.target.value === "none" ? null : e.target.value }, "Album updated")}>
            <option value="" disabled>Move to album…</option>
            <option value="none">No album</option>
            {albums.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
          </Select>
          <button type="button" disabled={pending} onClick={() => bulk({ visible: true }, "Published")}>Publish</button>
          <button type="button" disabled={pending} onClick={() => bulk({ visible: false }, "Moved to drafts")}>Unpublish</button>
          {confirming
            ? <button type="button" className="danger" disabled={pending}
                onClick={() => run(() => deletePhotos(selected), "Deleted", () => { setSelected([]); setConfirming(false); })}>Confirm delete</button>
            : <button type="button" disabled={pending} onClick={() => setConfirming(true)}>Delete</button>}
          <button type="button" onClick={() => { setSelected([]); setConfirming(false); }}>Clear</button>
        </div>
      )}

      <AdminTable
        data={photos}
        columns={[
          { key: "media", header: "", render: r => (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.media.thumbUrl} alt={r.alt || r.caption || "Photo"} loading="lazy" className="admin-thumb" />
          ) },
          { key: "caption", header: "Caption", render: r => (
            <span style={{ fontWeight: 600 }}>
              {r.featured && <Star size={13} aria-label="Featured" style={{ display: "inline", marginRight: 6 }} />}
              {r.caption || <span style={{ color: "var(--muted)", fontWeight: 400 }}>{r.media.name || "Untitled"}</span>}
            </span>
          ) },
          { key: "album", header: "Album", render: r => r.album?.title ?? "" },
          { key: "takenAt", header: "Taken", wide: true, render: r => (r.takenAt ? formatDay(r.takenAt) : "") },
        ]}
        searchKeys={["caption", "alt", "location"]}
        searchText={r => `${r.album?.title ?? ""} ${r.media.name}`}
        selected={selected} onSelect={ids => { setSelected(ids); setConfirming(false); }}
        onEdit={setEditing}
        onDelete={async id => { await deletePhotos([id]); setSelected(s => s.filter(x => x !== id)); router.refresh(); }}
        onToggleVisible={async (id, visible) => { await updatePhotos([id], { visible }); router.refresh(); }}
        onReorder={async ids => { await reorderPhotos(ids); router.refresh(); }}
      />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "48px 0 20px" }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>Albums</h2>
        <button type="button" onClick={() => setAlbum("new")} className="admin-btn-primary">+ Add Album</button>
      </div>
      <AdminTable
        data={albums}
        columns={[
          { key: "title", header: "Title", render: r => <span style={{ fontWeight: 600 }}>{r.title}</span> },
          { key: "count", header: "Photos", render: r => r._count.photos },
        ]}
        onEdit={setAlbum}
        onDelete={async id => { await deleteAlbum(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await toggleAlbumVisible(id, v); router.refresh(); }}
        onReorder={async ids => { await reorderAlbums(ids); router.refresh(); }}
      />

      <AdminDialog title="Edit Photo" open={!!editing} onClose={() => setEditing(null)}>
        {editing && (
          <form onSubmit={savePhoto}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={editing.media.thumbUrl} alt="" style={{ maxHeight: 220, borderRadius: 10, marginBottom: 18 }} />
            <FieldWrap label="Caption"><Textarea name="caption" defaultValue={editing.caption} style={{ minHeight: 70 }} /></FieldWrap>
            <FieldWrap label="Alt text (describe the photo for people who can't see it)"><Input name="alt" defaultValue={editing.alt} /></FieldWrap>
            <FieldWrap label="Location (shown publicly)"><Input name="location" defaultValue={editing.location} /></FieldWrap>
            <FieldWrap label="Date taken"><Input name="takenAt" type="date" defaultValue={dayValue(editing.takenAt)} /></FieldWrap>
            <FieldWrap label="Album"><Select name="albumId" defaultValue={editing.albumId ?? ""}>{albumOptions}</Select></FieldWrap>
            <ToggleField name="featured" label="Featured" defaultChecked={editing.featured} />
            <ToggleField name="visible" label="Published" defaultChecked={editing.visible} />
            <SubmitButton loading={pending} />
          </form>
        )}
      </AdminDialog>

      <AdminDialog title={album === "new" ? "New Album" : "Edit Album"} open={!!album} onClose={() => setAlbum(null)}>
        <form onSubmit={submitAlbum}>
          <FieldWrap label="Title"><Input name="title" defaultValue={album && album !== "new" ? album.title : ""} required /></FieldWrap>
          <FieldWrap label="Address (leave empty to use the title)"><Input name="slug" defaultValue={album && album !== "new" ? album.slug : ""} placeholder="summer-2026" /></FieldWrap>
          <ToggleField name="visible" label="Show as a tab on the Photos page" defaultChecked={album && album !== "new" ? album.visible : true} />
          <SubmitButton loading={pending} />
        </form>
      </AdminDialog>
    </div>
  );
}
