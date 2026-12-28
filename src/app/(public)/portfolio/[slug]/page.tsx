import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PhotoGallery } from "@/components/public/PhotoGallery";
import { getCaseStudy, getCaseStudyImages, getPortfolio } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import { projectHref } from "@/lib/projects";
import { excerpt } from "@/lib/thoughts";

export const revalidate = 60;

interface Props { params: Promise<{ slug: string }>; }

export async function generateStaticParams() {
  return (await getPortfolio()).caseStudies.map(c => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const study = await getCaseStudy(slug);
  if (!study) return {};
  const { title } = study;
  const description = excerpt(study.outcomeMd || study.problemMd || study.workMd, 160) || study.role;
  return { title, description, openGraph: { title, description, url: `/portfolio/${slug}`, ...(study.coverUrl && { images: [study.coverUrl] }) } };
}

export default async function CaseStudyPage({ params }: Props) {
  const study = await getCaseStudy((await params).slug);
  if (!study) notFound();
  const images = await getCaseStudyImages(study.images);
  const parts = [["The problem", study.problemMd], ["What I did", study.workMd], ["Outcome", study.outcomeMd]].filter(([, md]) => md);
  const project = study.project?.visible ? study.project : null;
  const href = project ? projectHref(project) : undefined;

  return (
    <article className="article">
      <Link href="/portfolio" className="back-link">← Portfolio</Link>
      {study.role && <div className="article-meta"><span>{study.role}</span></div>}
      <h1>{study.title}</h1>
      {project && href && (
        <p className="article-foot case-role">
          Project: {href.startsWith("/") ? <Link href={href}>{project.title}</Link> : <a href={href} target="_blank" rel="noopener noreferrer">{project.title}</a>}
        </p>
      )}
      {study.coverUrl && <Image src={study.coverUrl} alt="" width={1200} height={630} sizes="(max-width:760px) 100vw, 720px" priority className="article-cover" />}
      {parts.map(([title, md]) => (
        <section key={title} className="case-part">
          <h2>{title}</h2>
          <div className="prose-content" dangerouslySetInnerHTML={{ __html: renderMarkdown(md) }} />
        </section>
      ))}
      {images.length > 0 && (
        <section className="case-part" aria-label="Images">
          <Suspense>
            <PhotoGallery photos={images.map((m, i) => ({
              id: m.id, src: m.displayUrl, thumb: m.thumbUrl, blur: m.blur, width: m.width, height: m.height, alt: `${study.title}, image ${i + 1} of ${images.length}`,
            }))} />
          </Suspense>
        </section>
      )}
    </article>
  );
}
