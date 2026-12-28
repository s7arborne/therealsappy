"use client";
import { useCallback, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { FavoriteFilm } from "@prisma/client";
import { FieldWrap, Input, Textarea, SubmitButton } from "@/components/admin/FormField";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { importFromLetterboxd, resetPoster, savePoster } from "@/lib/actions/letterboxd";
import type { DiaryEntry } from "@/lib/letterboxd";
import { bookmarklet } from "./bookmarklet";

type Film = DiaryEntry & { custom: boolean };

const h2 = { fontSize: 18, fontWeight: 600, marginBottom: 12 };
const linkStyle = { color: "var(--accent)" };

function Poster({ src }: { src: string }) {
  return src
    ? <Image src={src} alt="" width={56} height={84} style={{ borderRadius: 6, objectFit: "cover" }} />
    : <span style={{ display: "block", width: 56, height: 84, borderRadius: 6, background: "var(--glass)" }} />;
}

export function LetterboxdClient({ username, films, favorites }: { username: string | null; films: Film[]; favorites: FavoriteFilm[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<Film | null>(null);

  // React refuses javascript: links in JSX, so the bookmark's address is set on the element.
  const bookmarkRef = useCallback((el: HTMLAnchorElement | null) => {
    if (el && username) el.setAttribute("href", bookmarklet(username));
  }, [username]);

  const run = (action: () => ReturnType<typeof savePoster>, done?: () => void) =>
    startTransition(async () => {
      try {
        const r = await action();
        if (!r.ok) { toast.error(r.error); return; }
        toast.success(r.message); done?.(); router.refresh();
      } catch { toast.error("Failed"); }
    });

  if (!username) {
    return <p className="admin-empty">Add your Letterboxd link under Settings → Social Links first.</p>;
  }

  const profile = `https://letterboxd.com/${username}/`;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 32 }}>Letterboxd</h1>

      <section style={{ marginBottom: 48, maxWidth: 640 }}>
        <h2 style={h2}>Import posters and Top 4</h2>
        <ol style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.7, paddingLeft: 20, marginBottom: 18, listStyle: "decimal" }}>
          <li>
            Once only: drag this button to your bookmarks bar:{" "}
            <a ref={bookmarkRef} onClick={e => { e.preventDefault(); toast("Drag this to your bookmarks bar instead of clicking it."); }}
              className="admin-btn-primary" style={{ display: "inline-block", padding: "3px 12px", fontSize: 13, cursor: "grab" }}>
              Copy my posters
            </a>
          </li>
          <li>
            Open your <a href={profile} target="_blank" rel="noopener noreferrer" style={linkStyle}>profile</a> for
            your Top 4, or your <a href={`${profile}diary/`} target="_blank" rel="noopener noreferrer" style={linkStyle}>diary</a> for
            your last 50 films. Let the posters load, then click the bookmark.
          </li>
          <li>Paste what it copied here.</li>
        </ol>
        <form onSubmit={e => { e.preventDefault(); run(() => importFromLetterboxd(text), () => setText("")); }}>
          <Textarea aria-label="Copied posters" value={text} onChange={e => setText(e.target.value)} required
            placeholder="Paste here" style={{ minHeight: 80, marginBottom: 12, fontFamily: "monospace", fontSize: 12 }} />
          <SubmitButton label="Import" loading={pending} />
        </form>
      </section>

      <section style={{ marginBottom: 48 }}>
        <h2 style={h2}>Top 4</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
          {favorites.map(f => (
            <div key={f.slug} style={{ width: 110, fontSize: 13 }}>
              <Poster src={f.posterUrl} />
              <div style={{ marginTop: 6 }}>{f.filmTitle}</div>
            </div>
          ))}
          {!favorites.length && <p style={{ color: "var(--muted)", fontSize: 14 }}>Import from your profile page to fill this in.</p>}
        </div>
      </section>

      <section>
        <h2 style={h2}>Recent films</h2>
        <table className="admin-table">
          <thead><tr><th>Poster</th><th>Film</th><th>Using</th><th /></tr></thead>
          <tbody>
            {films.map(f => (
              <tr key={f.slug} className="admin-row">
                <td style={{ width: 80 }}><Poster src={f.posterUrl} /></td>
                <td style={{ fontWeight: 600 }}>{f.filmTitle}{f.year ? ` (${f.year})` : ""}</td>
                <td style={{ color: "var(--muted)" }}>{f.custom ? "Custom" : "Default"}</td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  <button type="button" className="admin-icon-btn" disabled={pending} onClick={() => setEditing(f)}>Set poster</button>
                  {f.custom && (
                    <button type="button" className="admin-icon-btn danger" disabled={pending}
                      onClick={() => run(() => resetPoster(f.slug))}>Use default</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!films.length && <p className="admin-empty">No films in your Letterboxd feed right now.</p>}
      </section>

      <AdminDialog title={editing ? `Poster for ${editing.filmTitle}` : ""} open={!!editing} onClose={() => setEditing(null)}>
        <form onSubmit={e => {
          e.preventDefault();
          const url = new FormData(e.currentTarget).get("posterUrl") as string;
          if (editing) run(() => savePoster(editing.slug, url), () => setEditing(null));
        }}>
          <FieldWrap label="Poster image address">
            <Input name="posterUrl" type="url" required defaultValue={editing?.custom ? editing.posterUrl : ""} placeholder="https://a.ltrbxd.com/resized/…" />
          </FieldWrap>
          <SubmitButton loading={pending} />
        </form>
      </AdminDialog>
    </div>
  );
}
