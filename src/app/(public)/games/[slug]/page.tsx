import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { GameCover } from "@/components/public/GameCard";
import { RatingStars } from "@/components/public/RatingStars";
import { SectionEntry } from "@/components/public/SectionEntry";
import { SectionHeader } from "@/components/public/SectionHeader";
import { getGame, getGames } from "@/lib/content";
import { formatDay } from "@/lib/dates";
import { htmlToText, renderMarkdown } from "@/lib/markdown";

export const revalidate = 60;

interface Props { params: Promise<{ slug: string }>; }

export async function generateStaticParams() {
  return (await getGames()).map(g => ({ slug: g.slug! }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = await getGame((await params).slug);
  if (!game) return {};
  const description = game.reviewMd ? htmlToText(renderMarkdown(game.reviewMd)).slice(0, 160) : [game.status, game.platform, game.genre].filter(Boolean).join(" · ");
  return {
    title: game.title,
    description,
    ...(game.coverUrl && { openGraph: { title: game.title, description, images: [game.coverUrl] } }),
  };
}

export default async function GamePage({ params }: Props) {
  const game = await getGame((await params).slug);
  if (!game) notFound();

  const facts: [string, React.ReactNode][] = [
    ["Status", game.status],
    ["Rating", game.stars && <RatingStars key="stars" stars={game.stars} />],
    ["Platform", game.platform],
    ["Genre", game.genre],
    ["Hours", game.hours],
    ["Started", game.startedAt && formatDay(game.startedAt)],
    ["Finished", game.finishedAt && formatDay(game.finishedAt)],
  ];

  return (
    <article className="section-page">
      <Link href="/games" className="back-link">← Games</Link>
      <header className="game-head">
        <GameCover game={game} sizes="(max-width:620px) 40vw, 220px" />
        <div>
          <h1>{game.title}</h1>
          <dl className="game-facts">
            {facts.filter(([, v]) => v).map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </div>
      </header>

      {game.reviewMd && (
        <section className="page-section">
          <SectionHeader title="Review" />
          <div className="prose-content" style={{ color: "var(--muted)", maxWidth: "65ch", lineHeight: 1.75 }}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(game.reviewMd) }} />
        </section>
      )}

      {game.logs.length > 0 && (
        <section>
          <SectionHeader title="Log" />
          <div className="entry-list">
            {game.logs.map(l => (
              <SectionEntry key={l.id} meta={formatDay(l.date)} tag={l.replay ? "Replay" : undefined}
                title={l.stars ? <RatingStars stars={l.stars} /> : l.replay ? "Replayed" : "Played"}
                description={l.note || undefined} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
