"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Thought } from "@prisma/client";
import type { Editor } from "@tiptap/core";
import { ArrowLeft, ImagePlus, Settings2, X } from "lucide-react";
import { toast } from "sonner";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { FieldWrap, Input, Textarea } from "@/components/admin/FormField";
import { RichEditor } from "@/components/admin/editor/RichEditor";
import { useUnsavedChanges } from "@/components/admin/useUnsavedChanges";
import { saveThought } from "@/lib/actions/thoughts";
import { dayValue, today } from "@/lib/dates";
import { autoSlug, isAutoSlug } from "@/lib/slug";
import { uploadImage } from "@/lib/upload-client";
import { UPLOAD_TYPES } from "@/lib/upload-limits";

interface Post {
  type: "blog" | "journal"; title: string; topic: string; imageUrl: string; bodyMd: string; isNew: boolean;
  /** Empty follows the title. */
  slug: string;
  /** Empty means the day it is published. */
  publishedAt: string;
}

interface Props { thought: Thought | null; type: Post["type"]; list: string; }

const AUTOSAVE_MS = 1200;
const backupKey = (id: string | null) => `writing:${id ?? "new"}`;

// A copy on this device, for when the connection or the browser gives up. Storage can be full or blocked.
const readBackup = (id: string | null): { post: Post; at: number } | null => {
  try { return JSON.parse(localStorage.getItem(backupKey(id)) ?? "null"); } catch { return null; }
};
const writeBackup = (id: string | null, post: Post | null) => {
  try {
    if (post) localStorage.setItem(backupKey(id), JSON.stringify({ post, at: Date.now() }));
    else localStorage.removeItem(backupKey(id));
  } catch { /* the server copy still works */ }
};

const same = (a: Post, b: Post) => JSON.stringify(a) === JSON.stringify(b);
/** Addresses of uploaded pictures in some text. */
const pictures = (text: string) => text.match(/https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\/[^\s)"]+/g) ?? [];
const isEmpty = (p: Post) => !p.title.trim() && !p.bodyMd && !p.imageUrl;

export function Writer({ thought, type, list }: Props) {
  const router = useRouter();
  const [post, setPost] = useState<Post>(() => ({
    type, title: thought?.title ?? "", topic: thought?.topic ?? "", imageUrl: thought?.imageUrl ?? "", bodyMd: (thought?.bodyMd ?? "").trim(),
    isNew: thought?.isNew ?? false, publishedAt: dayValue(thought?.publishedAt ?? null),
    slug: thought && (thought.published || !isAutoSlug(thought.slug, thought.title)) ? thought.slug : "",
  }));
  const [live, setLive] = useState(thought?.published ?? false);
  const [status, setStatus] = useState<"saved" | "changed" | "saving" | "failed">("saved");
  const [backup, setBackup] = useState(() => {
    const found = readBackup(thought?.id ?? null);
    return found && !same(found.post, post) && !isEmpty(found.post) ? found : null;
  });
  const [round, setRound] = useState(0); // a new editor when a backup is put back
  const [settings, setSettings] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cover, setCover] = useState<number | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const editor = useRef<Editor | null>(null);
  const { markDirty, markSaved, confirmLeave } = useUnsavedChanges();

  // What the saving code reads, since a save can start while typing goes on.
  const now = useRef({ id: thought?.id ?? null, post, live, seen: new Set(pictures(`${thought?.imageUrl} ${thought?.bodyMd}`)) });
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Saves run one after another, so a new post is never created twice. */
  const save = (published: boolean, final = false): Promise<boolean> => {
    clearTimeout(timer.current);
    const work = queue.current.then(async () => {
      const { id, post: sent, seen } = now.current;
      setStatus("saving");
      try {
        const date = sent.publishedAt || (published ? today() : "");
        const r = await saveThought(id, { ...sent, published, publishedAt: date, release: final ? [...seen] : [] });
        if ("error" in r) {
          setStatus("failed"); toast.error(r.error);
          // Not ready to publish, but the draft itself is still worth keeping.
          if (published && !now.current.live) timer.current = setTimeout(() => void save(false), 0);
          return false;
        }
        writeBackup(id, null);
        now.current.id = r.id;
        now.current.live = published;
        setLive(published);
        if (!id) window.history.replaceState(null, "", `${list}/${r.id}`);
        if (now.current.post === sent) { setStatus("saved"); markSaved(); }
        else { setStatus("changed"); writeBackup(r.id, now.current.post); }
        return true;
      } catch {
        setStatus("failed");
        if (final) toast.error("Couldn't save. Your text is kept on this device.");
        return false;
      }
    });
    queue.current = work;
    return work;
  };

  // Drafts save themselves. A post that is already online waits for Update.
  const change = (part: Partial<Post>) => {
    const next = { ...now.current.post, ...part };
    now.current.post = next;
    pictures(`${part.imageUrl ?? ""} ${part.bodyMd ?? ""}`).forEach(url => now.current.seen.add(url));
    setPost(next);
    setStatus("changed");
    markDirty();
    writeBackup(now.current.id, next);
    clearTimeout(timer.current);
    if (!now.current.live && !isEmpty(next)) timer.current = setTimeout(() => void save(false), AUTOSAVE_MS);
  };

  // Coming back online saves what failed while away.
  const retry = useRef(() => {});
  useEffect(() => { retry.current = () => { if (status === "failed" && !live) void save(false); }; });
  useEffect(() => {
    const online = () => retry.current();
    window.addEventListener("online", online);
    return () => { window.removeEventListener("online", online); clearTimeout(timer.current); };
  }, []);

  const leave = async () => {
    if (live || isEmpty(post)) { if (!isEmpty(post) && !confirmLeave()) return; markSaved(); router.push(list); return; }
    if (status !== "saved" && !(await save(false))) { toast.error("Not saved yet. Your text is kept on this device."); return; }
    router.push(list);
  };

  const publish = async (published: boolean) => {
    if (uploading || cover !== null) { toast.error("Wait for the picture to finish uploading."); return; }
    if (!(await save(published, true))) return;
    toast.success(published ? (live ? "Updated" : "Published") : "Moved back to drafts");
    setSettings(false);
    router.push(list);
  };

  const uploadCover = async (file: File) => {
    setCover(0);
    try { change({ imageUrl: (await uploadImage(file, setCover)).displayUrl }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); }
    finally { setCover(null); }
  };

  const journal = post.type === "journal";
  const words = post.bodyMd.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
  const saved = isEmpty(post) ? "" : { saved: live ? "Up to date" : "Draft saved", changed: live ? "Changes not live yet" : "Saving soon…", saving: "Saving…", failed: "Not saved, kept on this device" }[status];

  return (
    <div className="writer">
      <h1 className="sr-only">{live ? "Edit post" : "Write"}</h1>
      <header className="writer-bar">
        <button type="button" className="admin-icon-btn" onClick={leave} aria-label="Back to Thoughts"><ArrowLeft size={20} /></button>
        <span className={`writer-status${status === "failed" ? " problem" : ""}`} role="status">{saved}</span>
        <span className="writer-words">{words} {words === 1 ? "word" : "words"}</span>
        <button type="button" className="admin-icon-btn" onClick={() => setSettings(true)} aria-label="Post settings"><Settings2 size={19} /></button>
        <button type="button" className="admin-btn-primary" onClick={() => (live ? void publish(true) : setSettings(true))}>{live ? "Update" : "Publish"}</button>
      </header>

      {backup && (
        <div className="admin-alert writer-backup" role="alert">
          <span>There are unsaved changes on this device from {new Date(backup.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.</span>
          <button type="button" className="admin-btn-plain" onClick={() => { change(backup.post); setRound(r => r + 1); setBackup(null); }}>Restore</button>
          <button type="button" className="admin-btn-plain" onClick={() => { writeBackup(now.current.id, null); setBackup(null); }}>Discard</button>
        </div>
      )}

      <article className="article writer-page">
        <div className="filter-tabs" role="group" aria-label="Type">
          {(["blog", "journal"] as const).map(t => (
            <button key={t} type="button" aria-pressed={post.type === t} onClick={() => change({ type: t })}>{t === "blog" ? "Blog post" : "Journal"}</button>
          ))}
        </div>

        <input ref={picker} type="file" accept={UPLOAD_TYPES.join(",")} hidden
          onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void uploadCover(f); }} />
        {post.imageUrl ? (
          <div className="writer-cover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.imageUrl} alt="Cover" />
            <span className="post-image-tools">
              <button type="button" onClick={() => picker.current?.click()} disabled={cover !== null}>{cover === null ? "Replace" : `${cover}%`}</button>
              <button type="button" onClick={() => change({ imageUrl: "" })} aria-label="Remove cover"><X size={15} aria-hidden /></button>
            </span>
          </div>
        ) : (
          <button type="button" className="writer-add-cover" onClick={() => picker.current?.click()} disabled={cover !== null}>
            <ImagePlus size={16} strokeWidth={1.7} aria-hidden /> {cover === null ? "Add a cover" : `Uploading ${cover}%`}
          </button>
        )}

        <Textarea className={`writer-title${journal ? " small" : ""}`} rows={1} aria-label="Title" placeholder={journal ? "Title (optional)" : "Title"} value={post.title} maxLength={200}
          autoFocus={!thought} enterKeyHint="next" onChange={e => change({ title: e.target.value.replace(/\n/g, " ") })}
          onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); editor.current?.commands.focus("start"); } }} />

        <RichEditor key={round} label="Post" initial={post.bodyMd} placeholder={journal ? "What happened today?" : "Start writing…"}
          onReady={e => { editor.current = e; }}
          onChange={(bodyMd, busy) => { setUploading(busy); if (bodyMd !== now.current.post.bodyMd) change({ bodyMd }); }} />
      </article>

      <AdminDialog title={live ? "Post settings" : "Ready to publish?"} open={settings} onClose={() => setSettings(false)} guard={false}>
        <form onSubmit={e => { e.preventDefault(); void publish(true); }}>
          <FieldWrap label="Topic" half><Input value={post.topic} onChange={e => change({ topic: e.target.value })} placeholder="Craft, Tech, Life…" maxLength={60} /></FieldWrap>
          <FieldWrap label="Date" half><Input type="date" value={post.publishedAt || today()} onChange={e => change({ publishedAt: e.target.value })} /></FieldWrap>
          <FieldWrap label="Page address">
            <Input value={post.slug} onChange={e => change({ slug: e.target.value })} placeholder={autoSlug(post.title, post.type, post.publishedAt || today())} autoCapitalize="off" />
          </FieldWrap>
          {thought?.published && post.slug !== thought.slug && <p className="admin-note" role="status">Links to the old address will stop working.</p>}
          <label className="admin-toggle">
            <input type="checkbox" checked={post.isNew} onChange={e => change({ isNew: e.target.checked })} />
            <span className="admin-toggle-track"><span className="admin-toggle-thumb" /></span>
            <span className="admin-toggle-label">Mark as New</span>
          </label>
          <div className="admin-save">
            {live && <button type="button" className="admin-btn-plain" onClick={() => void publish(false)}>Unpublish</button>}
            <button type="submit" className="admin-btn-primary" disabled={status === "saving"}>{live ? "Update" : "Publish now"}</button>
          </div>
        </form>
      </AdminDialog>
    </div>
  );
}
