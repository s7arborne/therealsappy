import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProjectLinks } from "@/components/public/ProjectCard";
import { getProject, getProjects } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import { excerpt } from "@/lib/thoughts";

export const revalidate = 60;

interface Props { params: Promise<{ slug: string }>; }

export async function generateStaticParams() {
  return (await getProjects()).flatMap(p => (p.slug ? [{ slug: p.slug }] : []));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return {};
  const { title } = project;
  const description = project.description || excerpt(project.bodyMd, 160);
  return { title, description, openGraph: { title, description, url: `/projects/${slug}`, ...(project.imageUrl && { images: [project.imageUrl] }) } };
}

export default async function ProjectPage({ params }: Props) {
  const project = await getProject((await params).slug);
  if (!project) notFound();

  return (
    <article className="article">
      <Link href="/projects" className="back-link">← Projects</Link>
      <div className="article-meta">
        {project.tag && <span>{project.tag}</span>}
        {project.status && <span>{project.status}</span>}
      </div>
      <h1>{project.title}</h1>
      {project.description && <p className="article-lead">{project.description}</p>}
      <div className="project-foot article-foot">
        {project.tags.map(t => <span key={t}>{t}</span>)}
        <span className="project-links">
          <ProjectLinks project={project} />
          {project.caseStudies.map(c => <Link key={c.id} href={`/portfolio/${c.slug}`} className="wallpaper-download">Case study: {c.title}</Link>)}
        </span>
      </div>
      {project.imageUrl && <Image src={project.imageUrl} alt="" width={1200} height={630} sizes="(max-width:760px) 100vw, 720px" priority className="article-cover" />}
      {project.bodyMd && <div className="prose-content" dangerouslySetInnerHTML={{ __html: renderMarkdown(project.bodyMd) }} />}
    </article>
  );
}
