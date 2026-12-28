"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { FavoriteFilm, Watched } from "@prisma/client";
import { FieldWrap, Input, Textarea, SubmitButton } from "@/components/admin/FormField";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { importFromLetterboxd, resetPoster, savePoster } from "@/lib/actions/letterboxd";
import { bookmarklet } from "./bookmarklet";
import { TopFourEditor } from "./TopFourEditor";

type Film = Watched & { custom: boolean };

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
  const importRef = useRef<HTMLFormElement>(null);
  const [editing, setEditing] = useState<Film | null>(null);

  // React refuses javascript: links in JSX, so the bookmark's address is set on the element.
  const bookmarkRef = useCallback((el: HTMLAnchorElement | null) => {
    if (el && username) el.setAttribute("href", bookmarklet(username, window.location.origin));
  }, [username]);

  // The bookmark opens this page with what it read after the #. It's only saved once Import is pressed.
  useEffect(() => {
    const copied = window.location.hash.match(/^#copied=(.*)$/)?.[1];
    const box = importRef.current?.elements.namedItem("copied");
    if (!copied || !(box instanceof HTMLTextAreaElement)) return;
    try { box.value = decodeURIComponent(copied); } catch { return; }
    // After Next has set up its router, which would otherwise put the address back.
    const tidy = setTimeout(() => {
      window.history.replaceState(null, "", window.location.pathname);
      toast("Got it from Letterboxd. Press Import to save.");
    });
    return () => clearTimeout(tidy);
  }, []);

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
        <h2 style={h2}>Update Top 4, watchlist and posters</h2>
        <ol style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.7, paddingLeft: 20, marginBottom: 18, listStyle: "decimal" }}>
          <li>
            Once only: drag this button to your bookmarks bar:{" "}
            <a ref={bookmarkRef} onClick={e => { e.preventDefault(); toast("Drag this to your bookmarks bar instead of clicking it."); }}
              className="admin-btn-primary" style={{ display: "inline-block", padding: "3px 12px", fontSize: 13, cursor: "grab" }}>
              Update my site
            </a>
          </li>
          <li>
            Open your <a href={profile} target="_blank" rel="noopener noreferrer" style={linkStyle}>profile</a> for
            your Top 4, your <a href={`${profile}watchlist/`} target="_blank" rel="noopener noreferrer" style={linkStyle}>watchlist</a>,
            or your <a href={`${profile}diary/`} target="_blank" rel="noopener noreferrer" style={linkStyle}>diary</a> for
            custom posters. Let the posters load, then click the bookmark.
          </li>
          <li>This page opens again with everything filled in. Press Import.</li>
        </ol>
        <form ref={importRef} onSubmit={e => {
          e.preventDefault();
          const form = e.currentTarget;
          run(() => importFromLetterboxd(String(new FormData(form).get("copied") ?? "")), () => form.reset());
        }}>
          <Textarea name="copied" aria-label="From the bookmark" required
            placeholder="Filled in by the bookmark" style={{ minHeight: 80, marginBottom: 12, fontFamily: "monospace", fontSize: 12 }} />
          <SubmitButton label="Import" loading={pending} />
        </form>
      </section>

      <section style={{ marginBottom: 48 }}>
        <h2 style={h2}>Top 4</h2>
        <TopFourEditor favorites={favorites} />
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
        {!films.length && <p className="admin-empty">No films yet. Press Sync now under Integrations.</p>}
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
