"use client";
import { useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { GameLog } from "@prisma/client";
import { FieldWrap, Input, StarsSelect, starsValue, SubmitButton, Textarea, ToggleField } from "@/components/admin/FormField";
import { deleteGameLog, saveGameLog } from "@/lib/actions/games";
import { dayValue, formatDay } from "@/lib/dates";
import { starsText } from "@/lib/stars";
import type { GameRow } from "./GamesClient";

/** Today where the visitor is, as a date field wants it. */
const today = () => new Date().toLocaleDateString("en-CA");

export function GameLogs({ game, onSaved }: { game: GameRow; onSaved: () => void }) {
  const [editing, setEditing] = useState<GameLog | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<void>, done: string) => startTransition(async () => {
    try { await action(); toast.success(done); onSaved(); }
    catch { toast.error("Failed"); }
  });

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    run(() => saveGameLog(game.id, editing?.id ?? null, {
      date: String(fd.get("date")), stars: starsValue(fd, "stars"), note: String(fd.get("note")), replay: fd.get("replay") === "on",
    }), "Saved");
  };

  return (
    <>
      {game.logs.length > 0 && (
        <ul className="admin-choices">
          {game.logs.map(l => (
            <li key={l.id}>
              <div className="row">
                <span className="grow">
                  {formatDay(l.date)} {starsText(l.stars)}{l.replay && " · Replay"}
                  {l.note && <><br /><small>{l.note}</small></>}
                </span>
                <button type="button" className="admin-icon-btn" aria-label="Edit entry" onClick={() => setEditing(l)}><Pencil size={16} /></button>
                <button type="button" className="admin-icon-btn danger" aria-label="Delete entry" disabled={pending}
                  onClick={() => { if (confirm("Delete this log entry?")) run(() => deleteGameLog(l.id), "Deleted"); }}><Trash2 size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form key={editing?.id ?? "new"} onSubmit={submit}>
        <div className="admin-pair">
          <FieldWrap label={editing ? "Date (editing)" : "Date"}><Input name="date" type="date" required defaultValue={editing ? dayValue(editing.date) : today()} /></FieldWrap>
          <FieldWrap label="Rating"><StarsSelect name="stars" defaultValue={editing?.stars} /></FieldWrap>
        </div>
        <FieldWrap label="Note"><Textarea name="note" defaultValue={editing?.note} style={{ minHeight: 80 }} /></FieldWrap>
        <ToggleField name="replay" label="Replay" defaultChecked={editing?.replay} />
        <SubmitButton label={editing ? "Save entry" : "Add entry"} loading={pending} />
      </form>
    </>
  );
}
