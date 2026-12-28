import { UtensilsCrossed } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { PageHeader } from "@/components/public/PageHeader";

export const metadata: Metadata = { title: "Food" };

export default function FoodPage() {
  return (
    <div className="section-page">
      <PageHeader title="Food" intro="Places I've eaten at, and places I want to." />
      <EmptyState icon={UtensilsCrossed} title="No places yet">{"They'll show up here once they're published."}</EmptyState>
    </div>
  );
}
