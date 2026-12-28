"use client";
import { useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useShowMore } from "@/components/admin/ShowMore";
import type { FoodVisit } from "@prisma/client";
import { FieldWrap, Input, StarsSelect, starsValue, SaveBar, Textarea } from "@/components/admin/FormField";
import { deleteFoodVisit, markVisited, saveFoodVisit } from "@/lib/actions/food";
import { dayValue, formatDay, today } from "@/lib/dates";
import type { SpotRow } from "./FoodClient";

interface Props { spot: SpotRow; onSaved: () => void; }

function useRun(onSaved: () => void) {
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<void>, done: string) => startTransition(async () => {
    try { await action(); toast.success(done); onSaved(); }
    catch { toast.error("Failed"); }
  });
  return [pending, run] as const;
}

export function MarkVisited({ spot, onSaved }: Props) {
  const [pending, run] = useRun(onSaved);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    run(() => markVisited(spot.id, {
      date: String(fd.get("date")), note: String(fd.get("note")), stars: starsValue(fd, "stars"), whatToOrder: String(fd.get("whatToOrder")),
    }), "Moved to Been");
  };
  return (
    <form onSubmit={submit}>
      <div className="admin-pair">
        <FieldWrap label="Visited on"><Input name="date" aria-label="Visited on" type="date" required defaultValue={today()} /></FieldWrap>
        <FieldWrap label="Rating"><StarsSelect name="stars" defaultValue={spot.stars} /></FieldWrap>
      </div>
      <FieldWrap label="What to order"><Textarea name="whatToOrder" aria-label="What to order" defaultValue={spot.whatToOrder} style={{ minHeight: 70 }} /></FieldWrap>
      <FieldWrap label="Note on this visit"><Textarea name="note" aria-label="Note on this visit" style={{ minHeight: 70 }} /></FieldWrap>
      <SaveBar label="Mark as visited" loading={pending} />
    </form>
  );
}

export function FoodVisits({ spot, onSaved }: Props) {
  const [editing, setEditing] = useState<FoodVisit | null>(null);
  const [shown, more] = useShowMore(spot.visits, 6);
  const [pending, run] = useRun(onSaved);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    run(() => saveFoodVisit(spot.id, editing?.id ?? null, { date: String(fd.get("date")), note: String(fd.get("note")) }), "Saved");
  };
  return (
    <>
      <form key={editing?.id ?? "new"} onSubmit={submit}>
        <FieldWrap label={editing ? "Date (editing)" : "Date"}><Input name="date" aria-label="Date" type="date" required defaultValue={editing ? dayValue(editing.date) : today()} /></FieldWrap>
        <FieldWrap label="Note"><Textarea name="note" aria-label="Note" defaultValue={editing?.note} style={{ minHeight: 70 }} /></FieldWrap>
        <SaveBar label={editing ? "Save visit" : "Add visit"} loading={pending} />
      </form>
      {spot.visits.length > 0 && (
        <ul className="admin-choices">
          {shown.map(v => (
            <li key={v.id}>
              <div className="row">
                <span className="grow">{formatDay(v.date)}{v.note && <><br /><small>{v.note}</small></>}</span>
                <button type="button" className="admin-icon-btn" aria-label="Edit visit" onClick={() => setEditing(v)}><Pencil size={16} /></button>
                <button type="button" className="admin-icon-btn danger" aria-label="Delete visit" disabled={pending}
                  onClick={() => { if (confirm("Delete this visit?")) run(() => deleteFoodVisit(v.id), "Deleted"); }}><Trash2 size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {more}
    </>
  );
}
