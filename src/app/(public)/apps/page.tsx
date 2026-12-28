import Image from "next/image";
import { AppWindow, ArrowUpRight } from "lucide-react";
import type { AppItem } from "@prisma/client";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { FilterTabs } from "@/components/public/FilterTabs";
import { PageHeader } from "@/components/public/PageHeader";
import { byCategory, DEVICES } from "@/lib/apps";
import { getApps } from "@/lib/content";

export const metadata: Metadata = { title: "Apps", description: "Apps I use and would install first." };

function AppRow({ app }: { app: AppItem }) {
  const inner = (
    <>
      <span className="dash-icon">
        {app.iconUrl ? <Image src={app.iconUrl} alt="" width={38} height={38} /> : <AppWindow size={16} strokeWidth={1.7} aria-hidden />}
      </span>
      <div>
        <h3 className="dash-title">{app.name}{app.dailyDriver && <span className="entry-tag">Daily driver</span>}</h3>
        {app.reason && <p>{app.reason}</p>}
      </div>
      {app.url && <ArrowUpRight size={16} strokeWidth={1.7} aria-hidden />}
    </>
  );
  return app.url
    ? <a href={app.url} target="_blank" rel="noopener noreferrer" className="app-row">{inner}</a>
    : <div className="app-row">{inner}</div>;
}

export default async function AppsPage({ searchParams }: { searchParams: Promise<{ device?: string | string[] }> }) {
  const [query, all] = await Promise.all([searchParams, getApps()]);
  const device = DEVICES.find(d => d.key === query.device) ?? DEVICES[0];
  const groups = byCategory(all.filter(a => a.devices.includes(device.key)));

  return (
    <div className="section-page">
      <div className="section-head">
        <PageHeader title="Apps" intro="Apps I use and would install first." />
        <FilterTabs label="Device" tabs={DEVICES.map(d => ({
          label: d.label, href: d === DEVICES[0] ? "/apps" : `/apps?device=${d.key}`, active: d === device,
        }))} />
        {groups.length === 0 && (
          <EmptyState icon={AppWindow} title={`No ${device.label === "Mac" ? "Mac" : device.key} apps yet`}>{"They'll show up here once they're published."}</EmptyState>
        )}
      </div>
      <div className="entry-list">
        {groups.map(([category, apps]) => (
          <section key={category} className="entry">
            <h2 className="entry-meta app-group">{category}</h2>
            <div className="entry-card app-card">
              <ul className="app-list">{apps.map(a => <li key={a.id}><AppRow app={a} /></li>)}</ul>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
