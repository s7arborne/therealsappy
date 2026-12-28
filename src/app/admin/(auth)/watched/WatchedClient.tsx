"use client";
import { useState, useTransition } from "react";
import { AdminTable } from "@/components/admin/AdminTable";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { FieldWrap, Input, Textarea, StarsSelect, starsValue, ToggleField, SubmitButton } from "@/components/admin/FormField";
import { createWatched, updateWatched, deleteWatched, toggleWatchedVisible } from "@/lib/actions/watched";
import { starsText } from "@/lib/stars";
import { toast } from "sonner";
import { format } from "date-fns";
import type { Watched } from "@prisma/client";
import { useRouter } from "next/navigation";

export function WatchedClient({ watched }: { watched: Watched[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Watched | null>(null);
  const [creating, setCreating] = useState(false);
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = {
      filmTitle: (fd.get("filmTitle") as string) ?? editing?.filmTitle,
      year: fd.get("year") as string || "",
      stars: starsValue(fd, "stars"),
      note: fd.get("note") as string || "",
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
    { key: "filmTitle", header: "Title" },
    { key: "year", header: "Year" },
    { key: "stars", header: "Rating", render: (r: Watched) => starsText(r.stars) },
    { key: "watchedAt", header: "Watched", render: (r: Watched) => format(new Date(r.watchedAt), "MMM d, yyyy") },
    { key: "source", header: "From", wide: true, render: (r: Watched) => (r.feedGuid ? "Letterboxd" : "Added by hand") },
  ];

  const c = editing ?? { id: "", filmTitle: "", year: "", stars: null, note: "", link: "", watchedAt: new Date(), visible: true, feedGuid: null };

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
          <FieldWrap label="Year"><Input name="year" defaultValue={c.year} placeholder="2024" /></FieldWrap>
          <FieldWrap label="Rating"><StarsSelect name="stars" defaultValue={c.stars} /></FieldWrap>
          <FieldWrap label="Watched Date"><Input name="watchedAt" type="date" defaultValue={new Date(c.watchedAt).toISOString().slice(0,10)} required /></FieldWrap>
          <FieldWrap label="Link URL"><Input name="link" defaultValue={c.link} /></FieldWrap>
          </>}
          <FieldWrap label="Note"><Textarea name="note" defaultValue={c.note} style={{ minHeight: 80 }} /></FieldWrap>
          <ToggleField name="visible" label="Visible" defaultChecked={c.visible} />
          <SubmitButton loading={pending} />
        </form>
      </AdminDialog>
    </div>
  );
}
