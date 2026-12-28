"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { FieldWrap, Input, Select, SaveBar, ToggleField } from "@/components/admin/FormField";
import { useShowMore } from "@/components/admin/ShowMore";
import { addSteamGames, listSteamGames } from "@/lib/actions/games";
import { GAME_STATUSES } from "@/lib/games";
import type { SteamGame } from "@/lib/steam";

export function SteamImport({ ready, onSaved }: { ready: boolean; onSaved: () => void }) {
  const [games, setGames] = useState<(SteamGame & { added: boolean })[] | null>(null);
  const [problem, setProblem] = useState("");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<number[]>([]);
  const [pending, startTransition] = useTransition();

  const matches = (games ?? []).filter(g => g.name.toLowerCase().includes(query.trim().toLowerCase()));
  const [shown, more] = useShowMore(matches, 12);

  if (!ready) return <p className="admin-note">Steam isn&apos;t set up yet. Add STEAM_API_KEY, as described under Integrations. Games can still be added by hand.</p>;

  const load = () => startTransition(async () => {
    setProblem("");
    try {
      const found = await listSteamGames();
      if ("error" in found) setProblem(found.error);
      else setGames(found.games);
    } catch { setProblem("Steam couldn't be reached. Try again in a moment."); }
  });

  if (!games) return (
    <>
      <p className="admin-note" style={{ marginBottom: 18 }}>
        Lists the games on your Steam account, recently played first. Only the ones you pick are added.
      </p>
      {problem && <p role="alert" style={{ color: "var(--accent)", fontSize: 13.5, marginBottom: 18 }}>{problem}</p>}
      <button type="button" className="admin-btn-primary" onClick={load} disabled={pending}>{pending ? "Loading…" : "Show my games"}</button>
    </>
  );

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!picked.length) { toast.error("Pick at least one game."); return; }
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const result = await addSteamGames(picked, { status: String(fd.get("status")), visible: fd.get("visible") === "on" });
        if ("error" in result) { toast.error(result.error); return; }
        toast.success(result.message); onSaved();
      } catch { toast.error("Adding the games failed."); }
    });
  };

  return (
    <form onSubmit={submit}>
      <Input type="search" aria-label="Search your Steam games" placeholder={`Search ${games.length} games`} value={query} onChange={e => setQuery(e.target.value)} />
      <ul className="admin-choices">
        {shown.map(g => (
          <li key={g.appId}>
            <label>
              <input type="checkbox" className="admin-check" disabled={g.added} checked={g.added || picked.includes(g.appId)}
                onChange={e => setPicked(e.target.checked ? [...picked, g.appId] : picked.filter(id => id !== g.appId))} />
              <span className="grow">{g.name}{g.recent && <small> · played recently</small>}</span>
              <small>{g.added ? "Added" : `${g.hours} h`}</small>
            </label>
          </li>
        ))}
      </ul>
      {more}
      <FieldWrap label="Status for these games">
        <Select name="status" defaultValue="On Deck">{GAME_STATUSES.map(s => <option key={s}>{s}</option>)}</Select>
      </FieldWrap>
      <SaveBar label={`Add ${picked.length || ""} ${picked.length === 1 ? "game" : "games"}`.replace("  ", " ")} loading={pending}><ToggleField name="visible" label="Publish right away" /></SaveBar>
    </form>
  );
}
