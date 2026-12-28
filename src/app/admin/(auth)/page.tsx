export const dynamic = "force-dynamic";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  AppWindow, ArrowUpRight, Briefcase, Camera, Film, FolderGit2, Gamepad2, Monitor, Music, Newspaper, PenLine, Plus, UtensilsCrossed, type LucideIcon,
} from "lucide-react";
import { SpotifyNotice } from "@/components/admin/SpotifyNotice";
import { RemoteArt } from "@/components/public/RemoteArt";
import { ADMIN_PATH, requireAdmin } from "@/lib/auth";
import { getDashboard } from "@/lib/dashboard";
import { isAllowedImage } from "@/lib/image-hosts";
import { getSpotifyState } from "@/lib/sync/spotify";

const to = (path: string) => `/${ADMIN_PATH}/${path}`;

function Tile({ label, path, Icon, live, total, wide, children }: {
  label: string; path: string; Icon: LucideIcon; live: number; total: number; wide?: boolean; children?: ReactNode;
}) {
  const hidden = total - live;
  return (
    <Link href={to(path)} className={`dash-tile${wide ? " wide" : ""}${total ? "" : " empty"}`}>
      <span className="dash-tile-head"><Icon size={16} strokeWidth={1.7} aria-hidden />{label}<ArrowUpRight size={15} strokeWidth={1.7} aria-hidden className="go" /></span>
      {children}
      <span className="dash-tile-foot">
        {total ? <><strong>{live}</strong> on the site{hidden > 0 && <small>{hidden} hidden</small>}</> : <><Plus size={14} strokeWidth={1.7} aria-hidden /> Add the first</>}
      </span>
    </Link>
  );
}

export default async function AdminDashboard() {
  await requireAdmin();
  const [{ name, live, totals, posters, covers, art, services }, spotify] = await Promise.all([getDashboard(), getSpotifyState()]);
  // Films and games in turn, so the fan mixes both.
  const fan = posters.flatMap((p, i) => [p, covers[i]]).concat(covers.slice(posters.length)).filter(c => !!c).slice(0, 5);

  return (
    <div className="dash">
      <section className="dash-hero">
        <div>
          <h1>Welcome back{name && `, ${name}`}<span>.</span></h1>
          <p>What&apos;s new today?</p>
          <div className="dash-actions">
            <Link href={to("thoughts/new")}><PenLine size={15} strokeWidth={1.7} aria-hidden />Write</Link>
            <Link href={to("photos")}><Camera size={15} strokeWidth={1.7} aria-hidden />Photos</Link>
            <Link href={to("games?new=1")}><Gamepad2 size={15} strokeWidth={1.7} aria-hidden />Log a game</Link>
            <Link href={to("music")}><Music size={15} strokeWidth={1.7} aria-hidden />Pick songs</Link>
          </div>
        </div>
        {fan.length > 2 && (
          <div className="dash-fan" aria-hidden>
            {fan.map((c, i) => (
              <span key={c.id} style={{ "--at": i - (fan.length - 1) / 2 } as React.CSSProperties}>
                <Image src={c.src} alt="" fill sizes="130px" style={{ objectFit: "cover" }} preload />
              </span>
            ))}
          </div>
        )}
      </section>

      <SpotifyNotice spotify={spotify} integrations={to("integrations")} />

      <Link href={to("integrations")} className="dash-services">
        {services.map(s => (
          <span key={s.name} className={s.state}>
            <i aria-hidden /><strong>{s.name}</strong>
            <small>{s.note || (s.lastSyncAt && `Synced ${formatDistanceToNow(s.lastSyncAt, { addSuffix: true })}`)}</small>
          </span>
        ))}
      </Link>

      <div className="dash-tiles">
        <Tile label="Watched" path="watched" Icon={Film} live={live.watched} total={totals.watched} wide>
          {posters.length > 0 && <Strip pictures={posters} />}
        </Tile>
        <Tile label="Games" path="games" Icon={Gamepad2} live={live.games} total={totals.games} wide>
          {covers.length > 0 && <Strip pictures={covers} />}
        </Tile>
        <Tile label="Music" path="music" Icon={Music} live={live.music} total={totals.music} wide>
          {art.length > 0 && (
            <span className="dash-strip square">
              {art.map(a => (
                <span key={a.id}>{isAllowedImage(a.src) ? <Image src={a.src} alt="" fill sizes="120px" style={{ objectFit: "cover" }} /> : <RemoteArt src={a.src} />}</span>
              ))}
            </span>
          )}
        </Tile>
        <Tile label="Photos" path="photos" Icon={Camera} live={live.photos} total={totals.photos} />
        <Tile label="Wallpapers" path="wallpapers" Icon={Monitor} live={live.wallpapers} total={totals.wallpapers} />
        <Tile label="Thoughts" path="thoughts" Icon={PenLine} live={live.thoughts} total={totals.thoughts} />
        <Tile label="Projects" path="projects" Icon={FolderGit2} live={live.projects} total={totals.projects} />
        <Tile label="Updates" path="updates" Icon={Newspaper} live={live.updates} total={totals.updates} />
        <Tile label="Food" path="food" Icon={UtensilsCrossed} live={live.food} total={totals.food} />
        <Tile label="Apps" path="apps" Icon={AppWindow} live={live.apps} total={totals.apps} />
        <Tile label="Case studies" path="portfolio" Icon={Briefcase} live={live.caseStudies} total={totals.caseStudies} />
      </div>
    </div>
  );
}

function Strip({ pictures }: { pictures: { id: string; src: string }[] }) {
  return (
    <span className="dash-strip">
      {pictures.slice(0, 4).map(p => <span key={p.id}><Image src={p.src} alt="" fill sizes="100px" style={{ objectFit: "cover" }} /></span>)}
    </span>
  );
}
