import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Gamepad2 } from "lucide-react";
import type { Game } from "@prisma/client";

/** The cover alone, or an icon tile when there isn't one. Fills its container's width at 2:3. */
export function GameCover({ game, sizes }: { game: Pick<Game, "coverUrl">; sizes: string }) {
  return (
    <span className="poster-frame">
      {game.coverUrl
        ? <Image src={game.coverUrl} alt="" fill sizes={sizes} style={{ objectFit: "cover" }} />
        : <span className="poster-fallback"><span className="dash-icon"><Gamepad2 size={16} strokeWidth={1.7} aria-hidden /></span></span>}
    </span>
  );
}

export function GameCard({ game, meta }: { game: Pick<Game, "coverUrl" | "title" | "slug">; meta?: ReactNode }) {
  return (
    <Link href={`/games/${game.slug}`} className="poster-card">
      <GameCover game={game} sizes="(max-width:620px) 50vw, 220px" />
      <h3 className="dash-title poster-title" title={game.title}>{game.title}</h3>
      {meta && <span className="dash-meta">{meta}</span>}
    </Link>
  );
}
