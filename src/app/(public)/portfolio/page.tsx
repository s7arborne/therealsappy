import Image from "next/image";
import Link from "next/link";
import { Briefcase, Download } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { PageHeader } from "@/components/public/PageHeader";
import { SectionHeader } from "@/components/public/SectionHeader";
import { getPortfolio } from "@/lib/content";
import { formatMonth } from "@/lib/dates";
import { groupBy } from "@/lib/group";
import { renderMarkdown } from "@/lib/markdown";
import { excerpt } from "@/lib/thoughts";

export const revalidate = 60;
export const metadata: Metadata = { title: "Portfolio", description: "Selected work and experience." };

export default async function PortfolioPage() {
  const { profile, caseStudies, experience, skills } = await getPortfolio();
  const empty = !profile?.introMd && !profile?.resumeUrl && !caseStudies.length && !experience.length && !skills.length;

  return (
    <div className="section-page">
      <PageHeader title="Portfolio" intro="Selected work and experience." />
      {empty && <EmptyState icon={Briefcase} title="Nothing here yet">Case studies and experience will show up here.</EmptyState>}

      {(profile?.introMd || profile?.resumeUrl) && (
        <section className="page-section portfolio-intro">
          {profile.introMd && <div className="prose-content" dangerouslySetInnerHTML={{ __html: renderMarkdown(profile.introMd) }} />}
          {profile.resumeUrl && (
            <a href={`${profile.resumeUrl}?download=1`} download className="resume-link"><Download size={15} strokeWidth={1.7} aria-hidden />Download résumé (PDF)</a>
          )}
        </section>
      )}

      {caseStudies.length > 0 && (
        <section className="page-section">
          <SectionHeader title="Selected work" />
          <div className="case-grid">
            {caseStudies.map(c => (
              <Link key={c.id} href={`/portfolio/${c.slug}`} className={`dash-card${c.coverUrl ? " dash-card-media" : ""}`}>
                {c.coverUrl
                  ? <span className="dash-media"><Image src={c.coverUrl} alt="" fill sizes="(max-width:620px) 100vw, 430px" style={{ objectFit: "cover" }} /></span>
                  : <span className="dash-icon"><Briefcase size={16} strokeWidth={1.7} aria-hidden /></span>}
                <div className={c.coverUrl ? "dash-media-foot" : undefined}>
                  <h3 className="dash-title">{c.title}</h3>
                  {c.role && <p className="case-role">{c.role}</p>}
                  {(c.outcomeMd || c.problemMd) && <p className="dash-sub">{excerpt(c.outcomeMd || c.problemMd, 140)}</p>}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {experience.length > 0 && (
        <section className="page-section">
          <SectionHeader title="Experience" />
          <ol className="timeline">
            {experience.map(e => (
              <li key={e.id}>
                <p className="timeline-when">{formatMonth(e.startedAt)} – {e.endedAt ? formatMonth(e.endedAt) : "Present"}</p>
                <div>
                  <h3 className="dash-title">{e.title}</h3>
                  <p className="case-role">
                    {e.url ? <a href={e.url} target="_blank" rel="noopener noreferrer">{e.company}</a> : e.company}{e.location && ` · ${e.location}`}
                  </p>
                  {e.description && <p className="food-text">{e.description}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {skills.length > 0 && (
        <section className="page-section">
          <SectionHeader title="Skills" />
          <dl className="skills">
            {groupBy(skills, s => s.group).map(([group, list]) => (
              <div key={group}>
                <dt>{group || "General"}</dt>
                <dd>{list.map(s => <span key={s.id} className="skill">{s.name}</span>)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
