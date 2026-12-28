import { Camera } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { PageHeader } from "@/components/public/PageHeader";

export const metadata: Metadata = { title: "Photos" };

export default function PhotosPage() {
  return (
    <div className="section-page">
      <PageHeader title="Photos" intro="Pictures I've taken." />
      <EmptyState icon={Camera} title="No photos yet">{"They'll show up here once they're published."}</EmptyState>
    </div>
  );
}
