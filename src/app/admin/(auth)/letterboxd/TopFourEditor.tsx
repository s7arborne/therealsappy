"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { FavoriteFilm } from "@prisma/client";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { FieldWrap, Input, SubmitButton } from "@/components/admin/FormField";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { addFavoriteByHand, removeFavorite, reorderFavorites } from "@/lib/actions/letterboxd";

type Result = Awaited<ReturnType<typeof removeFavorite>>;

export function TopFourEditor({ favorites }: { favorites: FavoriteFilm[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [pending, startTransition] = useTransition();
  const rows = useMemo(() => favorites.map(f => ({ ...f, id: f.slug })), [favorites]);

  const add = (action: () => Promise<Result>) => startTransition(async () => {
    try {
      const r = await action();
      if (!r.ok) { toast.error(r.error); return; }
      toast.success(r.message); setAdding(false); router.refresh();
    } catch { toast.error("Failed"); }
  });

  const byHand = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const text = (name: string) => String(fd.get(name) ?? "");
    add(() => addFavoriteByHand({ filmTitle: text("filmTitle"), year: text("year"), link: text("link"), posterUrl: text("posterUrl") }));
  };

  return (
    <>
      <AdminTable data={rows}
        columns={[
          // eslint-disable-next-line @next/next/no-img-element
          { key: "posterUrl", header: "", render: f => <img src={f.posterUrl} alt="" className="admin-thumb poster" /> },
          { key: "filmTitle", header: "Film", render: f => <span style={{ fontWeight: 600 }}>{f.filmTitle}{f.year && ` (${f.year})`}</span> },
        ]}
        onDelete={async slug => { const r = await removeFavorite(slug); router.refresh(); return r.ok ? r.message : undefined; }}
        onReorder={async slugs => { await reorderFavorites(slugs); router.refresh(); }} />
      {favorites.length < 4
        ? <button type="button" className="admin-btn-primary" style={{ marginTop: 16 }} onClick={() => setAdding(true)}>+ Add Film</button>
        : <p className="admin-note" style={{ marginTop: 14 }}>Remove a film to make room for another.</p>}

      <AdminDialog title="Add to Top 4" open={adding} onClose={() => setAdding(false)}>
        <form onSubmit={byHand}>
          <FieldWrap label="Title"><Input name="filmTitle" required /></FieldWrap>
          <FieldWrap label="Year"><Input name="year" inputMode="numeric" pattern="\d{4}" title="Four digits" /></FieldWrap>
          <FieldWrap label="Letterboxd address"><Input name="link" type="url" required placeholder="https://letterboxd.com/film/…" /></FieldWrap>
          <FieldWrap label="Poster"><ImageUpload name="posterUrl" /></FieldWrap>
          <SubmitButton label="Add" loading={pending} />
        </form>
      </AdminDialog>
    </>
  );
}
