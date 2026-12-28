"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Game, GameLog } from "@prisma/client";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminTable } from "@/components/admin/AdminTable";
import { useNewParam } from "@/components/admin/useNewParam";
import { deleteGame, reorderGames, toggleGameVisible } from "@/lib/actions/games";
import { starsText } from "@/lib/stars";
import { GameForm } from "./GameForm";
import { GameLogs } from "./GameLogs";
import { SteamImport } from "./SteamImport";

export type GameRow = Game & { logs: GameLog[] };

type Open = { kind: "new" } | { kind: "steam" } | { kind: "edit" | "logs"; game: GameRow };

export function GamesClient({ games, canSearch, canImport }: { games: GameRow[]; canSearch: boolean; canImport: boolean }) {
  const router = useRouter();
  const [adding, setAdding] = useNewParam();
  const [other, setOpen] = useState<Open | null>(null);
  const open: Open | null = other ?? (adding ? { kind: "new" } : null);
  const close = () => { setOpen(null); if (adding) setAdding(false); };
  const saved = () => { close(); router.refresh(); };

  const title = !open ? "" : open.kind === "new" ? "New Game" : open.kind === "steam" ? "Add from Steam"
    : open.kind === "edit" ? "Edit Game" : `Log for ${open.game.title}`;

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Games</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="admin-signout" style={{ width: "auto" }} onClick={() => setOpen({ kind: "steam" })}>Add from Steam</button>
          <button type="button" className="admin-btn-primary" onClick={() => setAdding(true)}>+ Add Game</button>
        </div>
      </div>

      <AdminTable data={games}
        columns={[
          { key: "coverUrl", header: "", render: g => g.coverUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={g.coverUrl} alt="" loading="lazy" className="admin-thumb poster" /> : null },
          { key: "title", header: "Title", render: g => (
            <><span style={{ fontWeight: 600 }}>{g.title}</span>{g.favoritePosition && <span className="admin-note"> · Top 4, #{g.favoritePosition}</span>}</>
          ) },
          { key: "status", header: "Status", wide: true },
          { key: "platform", header: "Platform", wide: true },
          { key: "stars", header: "Rating", wide: true, render: g => starsText(g.stars) },
          { key: "logs", header: "Log", render: g => (
            <button type="button" className="admin-log-btn" aria-label={`Log for ${g.title}`} onClick={() => setOpen({ kind: "logs", game: g })}>
              {g.logs.length ? `${g.logs.length} ${g.logs.length === 1 ? "log" : "logs"}` : "+ Log"}
            </button>
          ) },
        ]}
        searchKeys={["title", "platform", "genre", "status"]}
        onEdit={game => setOpen({ kind: "edit", game })}
        onDelete={async id => { await deleteGame(id); router.refresh(); }}
        onToggleVisible={async (id, v) => { await toggleGameVisible(id, v); router.refresh(); }}
        onReorder={async ids => { await reorderGames(ids); router.refresh(); }} />

      <AdminDialog title={title} open={!!open} onClose={close}>
        {open?.kind === "steam" && <SteamImport ready={canImport} onSaved={saved} />}
        {open?.kind === "logs" && <GameLogs game={open.game} onSaved={saved} />}
        {open?.kind === "new" && <GameForm game={null} canSearch={canSearch} onSaved={saved} />}
        {open?.kind === "edit" && <GameForm game={open.game} canSearch={canSearch} onSaved={saved} />}
      </AdminDialog>
    </div>
  );
}
