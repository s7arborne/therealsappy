"use client";
import Image from "next/image";
import { ArrowUpRight, ListMusic, Music } from "lucide-react";
import { isAllowedImage } from "@/lib/image-hosts";
import type { Pick } from "@/lib/music";
import { usePick } from "./MusicPlayer";
import { RemoteArt } from "./RemoteArt";

/** A square cover that plays in the mini player. The button sits under the artwork, which Spotify wants left clear. */
export function PlayCard({ pick }: { pick: Pick }) {
  const { active, label, Icon, onClick } = usePick(pick);
  const uploaded = isAllowedImage(pick.art);
  const Fallback = pick.kind === "song" ? Music : ListMusic;
  return (
    <div className={`poster-card play-card${active ? " active" : ""}`}>
      <button type="button" onClick={onClick} aria-label={label}>
        <span className={`poster-frame square${uploaded ? "" : " remote"}`}>
          {uploaded
            ? <Image src={pick.art} alt="" fill sizes="(max-width:620px) 50vw, 25vw" style={{ objectFit: "cover" }} />
            : <RemoteArt src={pick.art} fallback={<Fallback size={16} strokeWidth={1.7} aria-hidden />} />}
        </span>
        <span className="play-line"><span className="dash-title poster-title" title={pick.title}>{pick.title}</span><Icon size={15} strokeWidth={1.7} aria-hidden /></span>
      </button>
      <a href={pick.url} target="_blank" rel="noopener noreferrer" className="dash-meta">Open on Spotify</a>
    </div>
  );
}

/** One song in the list. */
export function SongRow({ pick }: { pick: Pick }) {
  const { active, label, Icon, onClick } = usePick(pick);
  return (
    <li className={`song-row${active ? " active" : ""}`}>
      <button type="button" onClick={onClick} aria-label={`${label} ${pick.by}`}>
        <Icon size={16} strokeWidth={1.7} aria-hidden />
        <span className="song-art"><RemoteArt src={pick.art} size={46} /></span>
        <span className="song-text"><span className="dash-title">{pick.title}</span> <small>{pick.by}</small></span>
      </button>
      <a href={pick.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${pick.title} on Spotify`}><ArrowUpRight size={16} strokeWidth={1.7} aria-hidden /></a>
    </li>
  );
}
