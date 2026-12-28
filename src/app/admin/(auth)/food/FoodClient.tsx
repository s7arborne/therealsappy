"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { FoodSpot, FoodVisit } from "@prisma/client";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { useNewParam } from "@/components/admin/useNewParam";
import { Select } from "@/components/admin/FormField";
import { deleteFoodSpot, reorderFoodSpots, toggleFoodSpotVisible } from "@/lib/actions/food";
import { byLastVisit } from "@/lib/food";
import { starsText } from "@/lib/stars";
import { FoodForm } from "./FoodForm";
import { FoodVisits, MarkVisited } from "./FoodVisits";

export type SpotRow = FoodSpot & { visits: FoodVisit[] };
export type FoodStatus = "been" | "wishlist";

type Open = { kind: "new" } | { kind: "edit" | "visits" | "visited"; spot: SpotRow };

export function FoodClient({ spots }: { spots: SpotRow[] }) {
  const router = useRouter();
  const [list, setList] = useState<FoodStatus>("been");
  const [adding, setAdding] = useNewParam();
  const [other, setOpen] = useState<Open | null>(null);
  const open: Open | null = other ?? (adding ? { kind: "new" } : null);
  const rows = useMemo(() => {
    const inList = spots.filter(s => s.status === list);
    return list === "been" ? byLastVisit(inList) : inList;
  }, [spots, list]);

  const close = () => { setOpen(null); if (adding) setAdding(false); };
  const saved = (status?: FoodStatus) => { if (status) setList(status); close(); router.refresh(); };

  const title = !open ? "" : open.kind === "new" ? "New Place" : open.kind === "edit" ? "Edit Place"
    : open.kind === "visits" ? `Visits to ${open.spot.name}` : `Been to ${open.spot.name}`;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Food</h1>
        <button type="button" className="admin-btn-primary" onClick={() => setAdding(true)}>+ Add Place</button>
      </div>
      <div className="admin-options">
        <label>Show <Select value={list} onChange={e => setList(e.target.value as FoodStatus)}>
          <option value="been">Been ({spots.filter(s => s.status === "been").length})</option>
          <option value="wishlist">Wishlist ({spots.filter(s => s.status === "wishlist").length})</option>
        </Select></label>
        <span>{list === "been" ? "Sorted by last visit." : "Drag to reorder."}</span>
      </div>

      <AdminTable key={list} data={rows}
        columns={[
          { key: "imageUrl", header: "", wide: true, render: s => s.imageUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={s.imageUrl} alt="" loading="lazy" className="admin-thumb" /> : null },
          { key: "name", header: "Place", render: s => (
            <><span style={{ fontWeight: 600 }}>{s.name}</span>{(s.area || s.city) && <><br /><span className="admin-note">{[s.area, s.city].filter(Boolean).join(", ")}</span></>}</>
          ) },
          { key: "cuisine", header: "Cuisine", wide: true },
          ...(list === "been" ? [{ key: "stars", header: "Rating", wide: true, render: (s: SpotRow) => starsText(s.stars) }] : []),
          { key: "visits", header: list === "been" ? "Visits" : "", render: s => list === "been"
            ? <button type="button" className="admin-log-btn" aria-label={`Visits to ${s.name}`} onClick={() => setOpen({ kind: "visits", spot: s })}>{s.visits.length ? `${s.visits.length} ${s.visits.length === 1 ? "visit" : "visits"}` : "+ Visit"}</button>
            : <button type="button" className="admin-log-btn" onClick={() => setOpen({ kind: "visited", spot: s })}
                aria-label={`Mark ${s.name} as visited`}>Visited</button> },
        ]}
        searchKeys={["name", "city", "area", "cuisine"]}
        searchText={s => s.tags.join(" ")}
        onEdit={spot => setOpen({ kind: "edit", spot })}
        onDelete={async id => { await deleteFoodSpot(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await toggleFoodSpotVisible(id, v); router.refresh(); }}
        onReorder={list === "wishlist" ? async ids => { await reorderFoodSpots(ids); router.refresh(); } : undefined} />

      <AdminDialog title={title} open={!!open} onClose={close}>
        {open?.kind === "new" && <FoodForm spot={null} initialStatus={list} spots={spots} onSaved={saved} />}
        {open?.kind === "edit" && <FoodForm spot={open.spot} initialStatus={list} spots={spots} onSaved={saved} />}
        {open?.kind === "visits" && <FoodVisits spot={open.spot} onSaved={() => saved()} />}
        {open?.kind === "visited" && <MarkVisited spot={open.spot} onSaved={() => saved("been")} />}
      </AdminDialog>
    </div>
  );
}
