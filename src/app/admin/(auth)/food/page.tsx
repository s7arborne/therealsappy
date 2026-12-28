export const dynamic = "force-dynamic";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { FoodClient } from "./FoodClient";

export default async function FoodPage() {
  await requireAdmin();
  const spots = await db.foodSpot.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }], include: { visits: { orderBy: { date: "desc" } } } });
  return <FoodClient spots={spots} />;
}
