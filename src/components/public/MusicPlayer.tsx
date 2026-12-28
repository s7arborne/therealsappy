"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { neighbour, type Pick } from "@/lib/music";
import { RemoteArt } from "./RemoteArt";

// Spotify's iFrame API: https://developer.spotify.com/documentation/embeds/references/iframe-api
interface Playback { isPaused: boolean; position: number; duration: number; }
interface Controller {
  play(): void; togglePlay(): void; destroy(): void;
  addListener(event: "ready", run: () => void): void;
  addListener(event: "playback_update", run: (e: { data: Playback }) => void): void;
}
interface SpotifyApi { createController(el: HTMLElement, options: { url: string; width: string; height: number }, done: (c: Controller) => void): void; }
declare global { interface Window { onSpotifyIframeApiReady?: (api: SpotifyApi) => void; } }

let api: Promise<SpotifyApi> | null = null;

/** Loads Spotify's player code the first time something is played, so just visiting never contacts it. */
function loadApi(): Promise<SpotifyApi> {
  return api ??= new Promise<SpotifyApi>((resolve, reject) => {
    window.onSpotifyIframeApiReady = resolve;
    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    script.onerror = () => { script.remove(); api = null; reject(new Error("Spotify's player didn't load.")); };
    document.body.append(script);
  });
}

interface Player { current: Pick | null; playing: boolean; toggle: (pick: Pick) => void; }
const PlayerContext = createContext<Player>({ current: null, playing: false, toggle: () => {} });
export const usePlayer = () => useContext(PlayerContext);

/** Wraps the public pages, so the music carries on while people move between them. */
export function MusicPlayer({ picks, children }: { picks: Pick[]; children: ReactNode }) {
  const [current, setCurrent] = useState<Pick | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  const controller = useRef<Controller | null>(null);
  const wanted = useRef<Pick | null>(null); // what should be playing, for callbacks that arrive later
  const list = useRef(picks);
  useEffect(() => { list.current = picks; }, [picks]);

  const clear = useCallback(() => {
    wanted.current = null;
    controller.current?.destroy();
    controller.current = null;
    holder.current?.replaceChildren();
    setPlaying(false); setFailed(false);
  }, []);
  const stop = useCallback(() => { clear(); setCurrent(null); }, [clear]);
  useEffect(() => clear, [clear]);

  // Every pick gets a fresh player: Spotify ignores play() while an existing one swaps to something else.
  const start = useCallback((pick: Pick) => {
    const run = async (pick: Pick) => {
      // A new object each time, so callbacks from an earlier start can tell they are out of date.
      const mine = { ...pick };
      clear();
      wanted.current = mine;
      setCurrent(mine);
      try {
        const spotify = await loadApi();
        if (wanted.current !== mine || !holder.current) return;
        const slot = document.createElement("div");
        holder.current.replaceChildren(slot);
        spotify.createController(slot, { url: `${mine.url}?theme=0`, width: "100%", height: 152 }, c => {
          if (wanted.current !== mine) { c.destroy(); return; }
          controller.current = c;
          holder.current?.querySelector("iframe")?.setAttribute("title", "Spotify player");
          let started = false;
          c.addListener("ready", () => { if (!started) c.play(); });
          c.addListener("playback_update", ({ data }) => {
            if (wanted.current !== mine) return;
            // A finished song isn't reported as paused. It just stays at its last moment.
            const over = started && data.duration > 0 && data.position >= data.duration;
            if (!data.isPaused && data.position > 0 && !over) started = true;
            setPlaying(!data.isPaused && !over);
            const next = over && neighbour(list.current, mine, 1);
            if (next) void run(next);
          });
        });
      } catch { if (wanted.current === mine) setFailed(true); }
    };
    void run(pick);
  }, [clear]);

  const toggle = useCallback((pick: Pick) => {
    if (wanted.current?.id === pick.id && controller.current) controller.current.togglePlay();
    else start(pick);
  }, [start]);

  const first = picks[0];
  const back = neighbour(picks, current, -1), next = neighbour(picks, current, 1);

  return (
    <PlayerContext.Provider value={{ current, playing, toggle }}>
      {children}
      {(first || current) && (
        <aside className={`mini-player${current ? " open" : ""}`} aria-label="Music player">
          {current ? (
            <div className="mini-head">
              <Link href="/music" className="mini-now">Now playing</Link>
              {current.kind === "song" && (
                <>
                  <button type="button" aria-label="Previous song" disabled={!back} onClick={() => back && start(back)}><SkipBack size={15} strokeWidth={1.7} aria-hidden /></button>
                  <button type="button" aria-label="Next song" disabled={!next} onClick={() => next && start(next)}><SkipForward size={15} strokeWidth={1.7} aria-hidden /></button>
                </>
              )}
              <button type="button" aria-label="Close player" onClick={stop}><X size={16} strokeWidth={1.7} aria-hidden /></button>
            </div>
          ) : (
            <button type="button" className="mini-start" onClick={() => start(first)} aria-label={`Play ${first.title} ${first.by}`}>
              <span className="song-art"><RemoteArt src={first.art} size={46} /></span>
              <span className="mini-title"><strong>{first.title}</strong> <small>{first.by}</small></span>
              <Play size={17} strokeWidth={1.7} aria-hidden />
            </button>
          )}
          {failed && current && <p role="alert">The player didn&apos;t load. <a href={current.url} target="_blank" rel="noopener noreferrer">Listen on Spotify</a></p>}
          <div ref={holder} className="mini-embed" hidden={!current || failed} />
        </aside>
      )}
    </PlayerContext.Provider>
  );
}

/** What a play button for this pick should show. */
export function usePick(pick: Pick) {
  const { current, playing, toggle } = usePlayer();
  const active = current?.id === pick.id;
  const on = active && playing;
  return { active, label: `${on ? "Pause" : "Play"} ${pick.title}`, Icon: on ? Pause : Play, onClick: () => toggle(pick) };
}
