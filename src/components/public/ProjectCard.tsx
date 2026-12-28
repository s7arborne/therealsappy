import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Code2 } from "lucide-react";
import type { Project } from "@prisma/client";
import { projectHref, projectLinks } from "@/lib/projects";

/** The live site and code links, shown on cards and on the project's own page. */
export function ProjectLinks({ project }: { project: Project }) {
  const { live, repo } = projectLinks(project);
  return (
    <>
      {live && <a href={live} target="_blank" rel="noopener noreferrer" className="wallpaper-download"><ArrowUpRight size={15} strokeWidth={1.7} aria-hidden /><span>Live site</span></a>}
      {repo && <a href={repo} target="_blank" rel="noopener noreferrer" className="wallpaper-download"><Code2 size={15} strokeWidth={1.7} aria-hidden /><span>Code</span></a>}
    </>
  );
}

/** One project. The title's link covers the card, so the links below it stay separate. No link, no hover. */
export function ProjectCard({ project: p }: { project: Project }) {
  const href = projectHref(p);
  const { live, repo } = projectLinks(p);
  const wide = p.featured && !!p.imageUrl;
  return (
    <article className="entry">
      <div className="entry-meta wrap">{p.tag}</div>
      <div className={`entry-card${href ? " linked" : ""}`}>
        {wide && <span className="project-cover"><Image src={p.imageUrl} alt="" fill sizes="(max-width:820px) 100vw, 660px" /></span>}
        <div className="entry-body">
          {p.imageUrl && !wide && <Image src={p.imageUrl} alt="" width={56} height={56} className="project-thumb" />}
          <div className="entry-content">
            <div className="entry-head">
              <h2 className="entry-title">
                {!href ? p.title : href.startsWith("/")
                  ? <Link href={href} className="card-link">{p.title}</Link>
                  : <a href={href} target="_blank" rel="noopener noreferrer" className="card-link">{p.title}</a>}
              </h2>
              {p.status && <span className="entry-tag">{p.status}</span>}
            </div>
            {p.description && <p className="entry-desc">{p.description}</p>}
            {(p.tags.length > 0 || live || repo) && (
              <div className="project-foot">
                {p.tags.map(t => <span key={t}>{t}</span>)}
                {(live || repo) && <span className="project-links"><ProjectLinks project={p} /></span>}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
