"use client";
import { useState, useTransition } from "react";
import { AdminTable } from "@/components/admin/AdminTable";
import { useNewParam } from "@/components/admin/useNewParam";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { FieldWrap, Input, Textarea, StarsSelect, starsValue, ToggleField, SaveBar } from "@/components/admin/FormField";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { createWatched, updateWatched, deleteWatched, toggleWatchedVisible } from "@/lib/actions/watched";
import { starsText } from "@/lib/stars";
import { toast } from "sonner";
import { format } from "date-fns";
import type { Watched } from "@prisma/client";
import { useRouter } from "next/navigation";

/** A saved review as plain text again, one line per paragraph. */
const reviewText = (html: string) =>
  html && [...new DOMParser().parseFromString(html, "text/html").body.children].map(p => p.textContent).join("\n\n");

export function WatchedClient({ watched }: { watched: Watched[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Watched | null>(null);
  const [creating, setCreating] = useNewParam();
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      filmTitle: (fd.get("filmTitle") as string) ?? editing?.filmTitle,
      year: fd.get("year") as string || "",
      stars: starsValue(fd, "stars"),
      note: fd.get("note") as string || "",
      review: fd.get("review") as string || "",
      posterUrl: fd.get("posterUrl") as string || "",
      link: fd.get("link") as string || "",
      watchedAt: (fd.get("watchedAt") as string) ?? new Date(c.watchedAt).toISOString().slice(0, 10),
      visible: fd.get("visible") === "on",
    };
    startTransition(async () => {
      try {
        if (editing) await updateWatched(editing.id, data);
        else await createWatched(data);
        toast.success("Saved"); setEditing(null); setCreating(false); router.refresh();
      } catch { toast.error("Failed"); }
    });
  };

  const cols = [
    { key: "filmTitle", header: "Title", render: (r: Watched) => <span style={{ fontWeight: 600 }}>{r.filmTitle}</span> },
    { key: "year", header: "Year", wide: true },
    { key: "stars", header: "Rating", wide: true, render: (r: Watched) => starsText(r.stars) },
    { key: "watchedAt", header: "Watched", wide: true, render: (r: Watched) => format(new Date(r.watchedAt), "MMM d, yyyy") },
    { key: "source", header: "From", wide: true, render: (r: Watched) => (r.feedGuid ? "Letterboxd" : "Added by hand") },
  ];

  const c = editing ?? { id: "", filmTitle: "", year: "", stars: null, note: "", link: "", reviewHtml: "", posterUrl: "", watchedAt: new Date(), visible: true, feedGuid: null };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Watched</h1>
        <button onClick={() => setCreating(true)} className="admin-btn-primary">+ Add Film</button>
      </div>
      <AdminTable data={watched} columns={cols} onEdit={setEditing} searchKeys={["filmTitle", "year"]}
        onDelete={async id => { const message = await deleteWatched(id); router.refresh(); return message; }}
        onToggleVisible={async (id, v) => { await toggleWatchedVisible(id, v); router.refresh(); }} />
      <AdminDialog title={editing ? "Edit Film" : "New Film"} open={!!editing || creating} onClose={() => { setEditing(null); setCreating(false); }}>
        <form onSubmit={handleSubmit}>
          {c.feedGuid ? (
            <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 16 }}>
              {c.filmTitle} comes from Letterboxd. Change its rating, review or date there and it updates here.
            </p>
          ) : <>
          <FieldWrap label="Title"><Input name="filmTitle" defaultValue={c.filmTitle} required /></FieldWrap>
          <FieldWrap label="Year" half><Input name="year" defaultValue={c.year} placeholder="2024" /></FieldWrap>
          <FieldWrap label="Rating" half><StarsSelect name="stars" defaultValue={c.stars} /></FieldWrap>
          <FieldWrap label="Watched on" half><Input name="watchedAt" type="date" defaultValue={new Date(c.watchedAt).toISOString().slice(0,10)} required /></FieldWrap>
          <FieldWrap label="Link" half><Input name="link" defaultValue={c.link} /></FieldWrap>
          <FieldWrap label="Poster"><ImageUpload name="posterUrl" defaultValue={c.posterUrl} /></FieldWrap>
          <FieldWrap label="Review"><Textarea name="review" defaultValue={reviewText(c.reviewHtml)} placeholder="Shows under Latest Reviews" style={{ minHeight: 100 }} /></FieldWrap>
          </>}
          <FieldWrap label="Note"><Textarea name="note" defaultValue={c.note} style={{ minHeight: 80 }} /></FieldWrap>
          <SaveBar loading={pending}><ToggleField name="visible" label="Visible" defaultChecked={c.visible} /></SaveBar>
        </form>
      </AdminDialog>
    </div>
  );
}
