import Link from "next/link";
import { PageHeader } from "@/components/public/PageHeader";

export default function NotFound() {
  return (
    <div className="section-page">
      <PageHeader title="Not here" intro="This page doesn't exist, or it was taken down." />
      <Link href="/" className="back-link">← Home</Link>
    </div>
  );
}
