import { Fragment } from "react";
import type { Metadata } from "next";
import { Greeting } from "@/components/public/Greeting";
import { HOME_RENDERERS } from "@/components/public/HomeSections";
import { TipsGrid } from "@/components/public/TipsGrid";
import { getHomeSections, getSiteSettings } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import { pageMeta } from "@/lib/seo";
import { DEFAULT_OG_IMAGE } from "@/lib/site";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return pageMeta({ title: s?.name ?? "s7arborne", description: s?.tagline || "Kept you waiting huh?", path: "/", image: DEFAULT_OG_IMAGE });
}

export default async function HomePage() {
  const [settings, sections] = await Promise.all([getSiteSettings(), getHomeSections()]);
  const shown = await Promise.all(sections.filter(s => s.visible).map(async s => ({ key: s.key, content: await HOME_RENDERERS[s.key]() })));
  const name = settings?.name ?? "Sappy";

  return (
    <>
      <Greeting introHtml={settings?.introMd ? renderMarkdown(settings.introMd) : ""} />
      <TipsGrid name={name} />
      {shown.map(s => <Fragment key={s.key}>{s.content}</Fragment>)}

      <footer style={{ marginTop: 70, paddingTop: 24, borderTop: "1px solid var(--line)",
        display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10,
        color: "var(--faint)", fontSize: 11.5 }}>
        <span>© {new Date().getFullYear()} {name}</span>
        <span>Built in the dark</span>
      </footer>
    </>
  );
}
