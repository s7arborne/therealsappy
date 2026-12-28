"use client";
import { useState } from "react";
import type { Playlist } from "@prisma/client";
import { toast } from "sonner";
import { FieldWrap, Input, SubmitButton } from "@/components/admin/FormField";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { savePlaylist } from "@/lib/actions/spotify";

export function PlaylistForm({ playlist, onSaved }: { playlist: Playlist | null; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const { error } = await savePlaylist(playlist?.id ?? null, {
        title: String(fd.get("title")), url: String(fd.get("url")), coverUrl: String(fd.get("coverUrl") ?? ""),
      });
      if (error) { toast.error(error); return; }
      toast.success("Saved"); onSaved();
    } catch { toast.error("Failed to save"); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit}>
      <FieldWrap label="Link to the playlist"><Input name="url" aria-label="Link" type="url" required defaultValue={playlist?.url} placeholder="https://open.spotify.com/playlist/…" /></FieldWrap>
      <FieldWrap label="Title"><Input name="title" aria-label="Title" required maxLength={200} defaultValue={playlist?.title} /></FieldWrap>
      <FieldWrap label="Cover"><ImageUpload name="coverUrl" defaultValue={playlist?.coverUrl} /></FieldWrap>
      <SubmitButton loading={saving} />
    </form>
  );
}
