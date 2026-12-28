"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { FieldWrap, Input, Select, StarsSelect, starsValue, SaveBar, Textarea, ToggleField } from "@/components/admin/FormField";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { saveFoodSpot } from "@/lib/actions/food";
import { today } from "@/lib/dates";
import type { FoodStatus, SpotRow } from "./FoodClient";

interface Props { spot: SpotRow | null; initialStatus: FoodStatus; spots: SpotRow[]; onSaved: (status: FoodStatus) => void; }

const small = { minHeight: 70 };

/** The fields worth filling in on the spot come first; the rest is folded away. */
export function FoodForm({ spot, initialStatus, spots, onSaved }: Props) {
  const [status, setStatus] = useState<FoodStatus>(spot ? (spot.status as FoodStatus) : initialStatus);
  const [pending, startTransition] = useTransition();
  const been = status === "been";
  const known = (key: "city" | "area" | "cuisine") => [...new Set(spots.map(s => s[key]).filter(Boolean))];

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    // Fields for the other list aren't on screen, so what they held is kept.
    const text = (name: keyof SpotRow & string) => String(fd.get(name) ?? spot?.[name] ?? "");
    startTransition(async () => {
      try {
        const { error } = await saveFoodSpot(spot?.id ?? null, {
          status,
          name: text("name"), city: text("city"), area: text("area"), cuisine: text("cuisine"),
          priceLevel: Number(fd.get("priceLevel")) || null,
          mapsUrl: text("mapsUrl"), imageUrl: text("imageUrl"), tags: String(fd.get("tags") ?? ""),
          stars: been ? starsValue(fd, "stars") : spot?.stars ?? null,
          whatToOrder: text("whatToOrder"), notes: text("notes"), whyGo: text("whyGo"), suggestedBy: text("suggestedBy"),
          visible: fd.get("visible") === "on",
        }, String(fd.get("firstVisit") ?? ""));
        if (error) { toast.error(error); return; }
        toast.success("Saved"); onSaved(status);
      } catch { toast.error("Failed to save"); }
    });
  };

  return (
    <form onSubmit={submit}>
      <FieldWrap label="Name"><Input name="name" aria-label="Name" defaultValue={spot?.name} required maxLength={120} /></FieldWrap>
      <div className="admin-pair">
        <FieldWrap label="List">
          <Select aria-label="List" value={status} onChange={e => setStatus(e.target.value as FoodStatus)}>
            <option value="been">Been</option><option value="wishlist">Wishlist</option>
          </Select>
        </FieldWrap>
        <FieldWrap label="Cuisine"><Input name="cuisine" aria-label="Cuisine" list="food-cuisine" defaultValue={spot?.cuisine} maxLength={120} /></FieldWrap>
        <FieldWrap label="City"><Input name="city" aria-label="City" list="food-city" defaultValue={spot?.city} maxLength={120} /></FieldWrap>
        <FieldWrap label="Area"><Input name="area" aria-label="Area" list="food-area" defaultValue={spot?.area} maxLength={120} /></FieldWrap>
        {been && <FieldWrap label="Rating"><StarsSelect name="stars" defaultValue={spot?.stars} /></FieldWrap>}
        {been && !spot && <FieldWrap label="Visited on"><Input name="firstVisit" aria-label="Visited on" type="date" defaultValue={today()} /></FieldWrap>}
      </div>
      {(["cuisine", "city", "area"] as const).map(k => (
        <datalist key={k} id={`food-${k}`}>{known(k).map(v => <option key={v} value={v} />)}</datalist>
      ))}
      <FieldWrap label="Photo" half><ImageUpload name="imageUrl" defaultValue={spot?.imageUrl} /></FieldWrap>
      {been
        ? <FieldWrap label="What to order" half><Textarea name="whatToOrder" aria-label="What to order" defaultValue={spot?.whatToOrder} style={small} /></FieldWrap>
        : <FieldWrap label="Why I want to go" half><Textarea name="whyGo" aria-label="Why I want to go" defaultValue={spot?.whyGo} style={small} /></FieldWrap>}

      <details open={!!spot}>
        <summary className="admin-note" style={{ cursor: "pointer", padding: "6px 0", marginBottom: 12 }}>More details</summary>
        {been
          ? <FieldWrap label="Notes"><Textarea name="notes" aria-label="Notes" defaultValue={spot?.notes} style={small} /></FieldWrap>
          : <FieldWrap label="Suggested by"><Input name="suggestedBy" aria-label="Suggested by" defaultValue={spot?.suggestedBy} maxLength={120} /></FieldWrap>}
        <FieldWrap label="Google Maps link"><Input name="mapsUrl" aria-label="Google Maps link" type="url" defaultValue={spot?.mapsUrl} placeholder="https://maps.app.goo.gl/…" /></FieldWrap>
        <div className="admin-pair">
          <FieldWrap label="Price">
            <Select name="priceLevel" aria-label="Price" defaultValue={spot?.priceLevel ?? ""}>
              <option value="">Not set</option>
              {[1, 2, 3, 4].map(n => <option key={n} value={n}>{"$".repeat(n)}</option>)}
            </Select>
          </FieldWrap>
          <FieldWrap label="Tags, by commas"><Input name="tags" aria-label="Tags" defaultValue={spot?.tags.join(", ")} /></FieldWrap>
        </div>
      </details>
      <SaveBar loading={pending}><ToggleField name="visible" label="Published" defaultChecked={spot?.visible ?? true} /></SaveBar>
    </form>
  );
}
