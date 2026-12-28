export const dynamic = "force-dynamic";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppsClient } from "./AppsClient";

export default async function AppsPage() {
  await requireAdmin();
  return <AppsClient apps={await db.appItem.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }] })} />;
}
