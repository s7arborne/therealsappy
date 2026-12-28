"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { FieldWrap, Input, Select, StarsSelect, starsValue, SaveBar, ToggleField } from "@/components/admin/FormField";
import { RichField } from "@/components/admin/editor/RichField";
import { useShowMore } from "@/components/admin/ShowMore";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { findGames, saveGame } from "@/lib/actions/games";
import { dayValue } from "@/lib/dates";
import { GAME_STATUSES } from "@/lib/games";
import type { GameMatch } from "@/lib/igdb";
import type { GameRow } from "./GamesClient";

export function GameForm({ game, canSearch, onSaved }: { game: GameRow | null; canSearch: boolean; onSaved: () => void }) {
  const [title, setTitle] = useState(game?.title ?? "");
  const [platform, setPlatform] = useState(game?.platform ?? "");
  const [genre, setGenre] = useState(game?.genre ?? "");
  const [cover, setCover] = useState(game?.coverUrl ?? "");
  const [igdbId, setIgdbId] = useState(game?.igdbId ?? null);
  const [matches, setMatches] = useState<GameMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [pending, startTransition] = useTransition();
  const [shown, more] = useShowMore(matches, 5);

  // A status from before the current list is kept as a choice for the games that have it.
  const statuses = game && !GAME_STATUSES.includes(game.status) ? [...GAME_STATUSES, game.status] : GAME_STATUSES;

  const search = async () => {
    if (!title.trim()) { toast.error("Type a title first."); return; }
    setSearching(true);
    try {
      const found = await findGames(title);
      if ("error" in found) { toast.error(found.error); return; }
      setMatches(found.games);
      if (!found.games.length) toast("No games found with that title.");
    } catch { toast.error("The search failed. You can fill in the details by hand."); }
    finally { setSearching(false); }
  };

  const use = (m: GameMatch) => {
    setTitle(m.title); setIgdbId(m.igdbId); setMatches([]);
    if (m.platform) setPlatform(m.platform);
    if (m.genre) setGenre(m.genre);
    if (m.coverUrl) setCover(m.coverUrl);
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const text = (name: string) => String(fd.get(name) ?? "");
    startTransition(async () => {
      try {
        await saveGame(game?.id ?? null, {
          title, platform, genre, igdbId,
          status: text("status"),
          coverUrl: text("coverUrl"),
          stars: starsValue(fd, "stars"),
          reviewMd: text("reviewMd"),
          hours: text("hours") ? Number(text("hours")) : null,
          hoursOverridden: fd.get("hoursOverridden") === "on",
          startedAt: text("startedAt"),
          finishedAt: text("finishedAt"),
          favoritePosition: Number(text("favoritePosition")) || null,
          visible: fd.get("visible") === "on",
        });
        toast.success("Saved"); onSaved();
      } catch { toast.error("Failed to save"); }
    });
  };

  return (
    <form onSubmit={submit}>
      <FieldWrap label="Title">
        <div className="admin-find">
          <Input aria-label="Title" value={title} onChange={e => setTitle(e.target.value)} required maxLength={200} />
          {canSearch && <button type="button" className="admin-btn-primary" onClick={search} disabled={searching}>{searching ? "Searching…" : "Find"}</button>}
        </div>
      </FieldWrap>
      {!canSearch && !game && <p className="admin-note" style={{ marginBottom: 16 }}>Set up IGDB under Integrations to fill in the cover, genre and platforms from a search.</p>}
      {matches.length > 0 && (
        <ul className="admin-choices">
          {shown.map(m => (
            <li key={m.igdbId}>
              <button type="button" onClick={() => use(m)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {m.coverUrl ? <img src={m.coverUrl} alt="" className="admin-thumb poster" /> : <span className="admin-thumb poster" />}
                <span className="grow">{m.title} {m.year && `(${m.year})`}<br /><small>{m.platform}</small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {more}
      <FieldWrap label="Cover"><ImageUpload key={cover} name="coverUrl" defaultValue={cover} /></FieldWrap>
      <FieldWrap label="Platforms, separated by commas" half><Input aria-label="Platforms" value={platform} onChange={e => setPlatform(e.target.value)} placeholder="PC, Switch" /></FieldWrap>
      <FieldWrap label="Genre" half><Input aria-label="Genre" value={genre} onChange={e => setGenre(e.target.value)} /></FieldWrap>
      <div className="admin-pair">
        <FieldWrap label="Status">
          <Select name="status" defaultValue={game?.status ?? "Now Playing"}>{statuses.map(s => <option key={s}>{s}</option>)}</Select>
        </FieldWrap>
        <FieldWrap label="Rating"><StarsSelect name="stars" defaultValue={game?.stars} /></FieldWrap>
        <FieldWrap label="Started"><Input name="startedAt" type="date" defaultValue={dayValue(game?.startedAt ?? null)} /></FieldWrap>
        <FieldWrap label="Finished"><Input name="finishedAt" type="date" defaultValue={dayValue(game?.finishedAt ?? null)} /></FieldWrap>
        <FieldWrap label="Hours played"><Input name="hours" type="number" min={0} step="any" defaultValue={game?.hours ?? ""} /></FieldWrap>
        <FieldWrap label="Top 4">
          <Select name="favoritePosition" defaultValue={game?.favoritePosition ?? ""}>
            <option value="">Not in Top 4</option>
            {[1, 2, 3, 4].map(n => <option key={n} value={n}>Place {n}</option>)}
          </Select>
        </FieldWrap>
      </div>
      {game?.steamAppId && <ToggleField name="hoursOverridden" label="Keep these hours instead of Steam's" defaultChecked={game.hoursOverridden} />}
      <RichField name="reviewMd" label="Review" defaultValue={game?.reviewMd} placeholder="What did you think?" />
      <SaveBar loading={pending}><ToggleField name="visible" label="Published" defaultChecked={game?.visible ?? true} /></SaveBar>
    </form>
  );
}
