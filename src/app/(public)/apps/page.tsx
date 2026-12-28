import { AppWindow } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { PageHeader } from "@/components/public/PageHeader";

export const metadata: Metadata = { title: "Apps" };

export default function AppsPage() {
  return (
    <div className="section-page">
      <PageHeader title="Apps" intro="Apps I use and would install first." />
      <EmptyState icon={AppWindow} title="No apps yet">{"They'll show up here once they're published."}</EmptyState>
    </div>
  );
}
