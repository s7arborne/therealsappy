"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { FavoriteFilm } from "@prisma/client";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { FieldWrap, Input, SubmitButton } from "@/components/admin/FormField";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { addFavoriteByHand, addFavoriteFromTmdb, findFilms, removeFavorite, reorderFavorites } from "@/lib/actions/letterboxd";
import type { FilmMatch } from "@/lib/tmdb";

type Result = Awaited<ReturnType<typeof removeFavorite>>;

export function TopFourEditor({ favorites, canSearch }: { favorites: FavoriteFilm[]; canSearch: boolean }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [films, setFilms] = useState<FilmMatch[]>([]);
  const [pending, startTransition] = useTransition();
  const rows = useMemo(() => favorites.map(f => ({ ...f, id: f.slug })), [favorites]);

  const add = (action: () => Promise<Result>) => startTransition(async () => {
    try {
      const r = await action();
      if (!r.ok) { toast.error(r.error); return; }
      toast.success(r.message); setAdding(false); setFilms([]); setQuery(""); router.refresh();
    } catch { toast.error("Failed"); }
  });

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        const found = await findFilms(query);
        if ("error" in found) { toast.error(found.error); return; }
        setFilms(found.films);
        if (!found.films.length) toast("No films found.");
      } catch { toast.error("The search failed. You can add the film by hand."); }
    });
  };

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
        {canSearch ? (
          <>
            <form onSubmit={search} className="admin-find">
              <Input type="search" aria-label="Search films" placeholder="Search films" value={query} onChange={e => setQuery(e.target.value)} required />
              <button className="admin-btn-primary" disabled={pending}>Search</button>
            </form>
            <ul className="admin-choices">
              {films.map(f => (
                <li key={f.tmdbId}>
                  <button type="button" disabled={pending} onClick={() => add(() => addFavoriteFromTmdb(f.tmdbId))}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {f.posterUrl ? <img src={f.posterUrl} alt="" className="admin-thumb poster" /> : <span className="admin-thumb poster" />}
                    <span className="grow">{f.title} {f.year && `(${f.year})`}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="admin-note" style={{ marginBottom: 18 }}>Set up TMDB under Integrations to search for films here.</p>}
        <details open={!canSearch}>
          <summary className="admin-note" style={{ cursor: "pointer", marginBottom: 16 }}>Add by hand</summary>
          <form onSubmit={byHand}>
            <FieldWrap label="Title"><Input name="filmTitle" required /></FieldWrap>
            <FieldWrap label="Year"><Input name="year" inputMode="numeric" pattern="\d{4}" title="Four digits" /></FieldWrap>
            <FieldWrap label="Letterboxd address"><Input name="link" type="url" required placeholder="https://letterboxd.com/film/…" /></FieldWrap>
            <FieldWrap label="Poster"><ImageUpload name="posterUrl" /></FieldWrap>
            <SubmitButton label="Add" loading={pending} />
          </form>
        </details>
      </AdminDialog>
    </>
  );
}
