import { getFavoriteFilms, getWatched } from "@/lib/content";
import { SectionShell } from "@/components/public/SectionShell";
import { SectionHeader } from "@/components/public/SectionHeader";
import { TopFour } from "@/components/public/TopFour";
import { SectionEntry } from "@/components/public/SectionEntry";
import { format } from "date-fns";
import Image from "next/image";
import type { Metadata } from "next";

export const revalidate = 60;
export const metadata: Metadata = { title: "Watched" };

export default async function WatchedPage() {
  const [watched, favorites] = await Promise.all([getWatched(), getFavoriteFilms()]);
  return (
    <SectionShell title="Watched" intro="Films and shows I've been watching lately — usually at hours I shouldn't be awake.">
      {favorites.length > 0 && (
        <section className="section-head" style={{ marginBottom: 38 }}>
          <SectionHeader title="Top 4 Films" />
          <TopFour films={favorites} large />
        </section>
      )}
      {watched.map(w => (
        <SectionEntry key={w.id}
          meta={format(w.watchedAt, "MMM yyyy")}
          title={`${w.filmTitle}${w.year ? ` (${w.year})` : ""}`}
          description={[w.rating, w.note].filter(Boolean).join(" — ") || undefined}
          href={w.link || undefined}
          thumb={w.posterUrl
            ? <Image src={w.posterUrl} alt="" width={56} height={84} style={{ borderRadius: 6, objectFit: "cover" }} />
            : undefined} />
      ))}
    </SectionShell>
  );
}
