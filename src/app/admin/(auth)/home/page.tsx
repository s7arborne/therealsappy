export const dynamic = "force-dynamic";
import { requireAdmin } from "@/lib/auth";
import { getCounts } from "@/lib/content";
import { db } from "@/lib/db";
import { arrangeSections, type HomeKey } from "@/lib/home";
import { HomeClient } from "./HomeClient";

export default async function HomeAdminPage() {
  await requireAdmin();
  const [saved, counts, games, films, food] = await Promise.all([
    db.homeSection.findMany(),
    getCounts(),
    db.game.count({ where: { visible: true, status: "Now Playing" } }),
    db.favoriteFilm.count(),
    db.foodSpot.count({ where: { visible: true, status: "been" } }),
  ]);
  const items: Record<HomeKey, number> = { ...counts, games, films, food };
  return <HomeClient sections={arrangeSections(saved).map(s => ({ id: s.key, label: s.label, shows: s.shows, visible: s.visible, empty: !items[s.key] }))} />;
}
