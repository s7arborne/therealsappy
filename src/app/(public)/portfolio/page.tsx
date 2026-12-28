import { Briefcase } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { PageHeader } from "@/components/public/PageHeader";

export const metadata: Metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return (
    <div className="section-page">
      <PageHeader title="Portfolio" intro="Selected work and experience." />
      <EmptyState icon={Briefcase} title="Nothing here yet">Case studies and experience will show up here.</EmptyState>
    </div>
  );
}
