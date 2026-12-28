import { UtensilsCrossed } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { FilterTabs } from "@/components/public/FilterTabs";
import { FoodCard } from "@/components/public/FoodCard";
import { PageHeader } from "@/components/public/PageHeader";
import { getFoodSpots } from "@/lib/content";
import { byLastVisit } from "@/lib/food";

export const metadata: Metadata = { title: "Food", description: "Places I've eaten at, and places I want to." };

type Query = Record<"list" | "city" | "cuisine", string | string[] | undefined>;
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? "";
const choices = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

export default async function FoodPage({ searchParams }: { searchParams: Promise<Query> }) {
  const [query, all] = await Promise.all([searchParams, getFoodSpots()]);
  const list = one(query.list) === "wishlist" ? "wishlist" : "been";
  const inList = all.filter(s => s.status === list);
  const spots = list === "been" ? byLastVisit(inList) : inList;

  const cities = choices(spots.map(s => s.city));
  const cuisines = choices(spots.map(s => s.cuisine));
  const city = cities.find(c => c === one(query.city)) ?? "";
  const cuisine = cuisines.find(c => c === one(query.cuisine)) ?? "";
  const shown = spots.filter(s => (!city || s.city === city) && (!cuisine || s.cuisine === cuisine));

  const href = (next: Partial<Record<keyof Query, string>>) => {
    const values = { list: list === "wishlist" ? list : "", city, cuisine, ...next };
    const params = new URLSearchParams(Object.entries(values).filter(([, v]) => v));
    return params.size ? `/food?${params}` : "/food";
  };

  return (
    <div className="section-page">
      <div className="section-head">
        <PageHeader title="Food" intro="Places I've eaten at, and places I want to." />
        <div className="filter-rows">
          <FilterTabs label="List" tabs={[
            { label: "Been", href: "/food", active: list === "been" },
            { label: "Wishlist", href: "/food?list=wishlist", active: list === "wishlist" },
          ]} />
          {cities.length > 1 && (
            <FilterTabs label="City" tabs={["", ...cities].map(c => ({ label: c || "Any city", href: href({ city: c }), active: c === city }))} />
          )}
          {cuisines.length > 1 && (
            <FilterTabs label="Cuisine" tabs={["", ...cuisines].map(c => ({ label: c || "Any cuisine", href: href({ cuisine: c }), active: c === cuisine }))} />
          )}
        </div>
        {spots.length === 0 && (
          <EmptyState icon={UtensilsCrossed} title={list === "been" ? "No places yet" : "Nothing on the wishlist yet"}>
            {"They'll show up here once they're published."}
          </EmptyState>
        )}
        {spots.length > 0 && shown.length === 0 && <EmptyState icon={UtensilsCrossed} title="Nothing matches">Try another city or cuisine.</EmptyState>}
      </div>
      <div className="entry-list">{shown.map(s => <FoodCard key={s.id} spot={s} />)}</div>
    </div>
  );
}
