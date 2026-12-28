import { getThought, getPublishedThoughts } from "@/lib/content";
import { formatDay } from "@/lib/dates";
import { renderMarkdown } from "@/lib/markdown";
import { excerpt, readingMinutes, thoughtTitle } from "@/lib/thoughts";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

export const revalidate = 60;

export async function generateStaticParams() {
  const thoughts = await getPublishedThoughts();
  return thoughts.map(t => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const thought = await getThought(slug);
  if (!thought) return {};
  const title = thoughtTitle(thought);
  const description = excerpt(thought.bodyMd, 160);
  return {
    title, description,
    openGraph: {
      type: "article", title, description, url: `/thoughts/${slug}`,
      ...(thought.publishedAt && { publishedTime: thought.publishedAt.toISOString() }),
      ...(thought.imageUrl && { images: [thought.imageUrl] }),
    },
  };
}

export default async function ThoughtPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const thought = await getThought(slug);
  if (!thought) notFound();
  const journal = thought.type === "journal";

  return (
    <article className="article">
      <Link href={journal ? "/thoughts?type=journal" : "/thoughts"} className="back-link">← {journal ? "Journal" : "Thoughts"}</Link>
      <div className="article-meta">
        {thought.isNew && <span style={{ color: "var(--accent)" }}>● New</span>}
        {thought.topic && <span>{thought.topic}</span>}
        {thought.publishedAt && thought.title && <span>{formatDay(thought.publishedAt)}</span>}
        <span>{readingMinutes(thought.bodyMd)} min read</span>
      </div>
      <h1 className={journal ? "small" : undefined}>{thoughtTitle(thought)}</h1>
      {thought.imageUrl && (
        <Image src={thought.imageUrl} alt="" width={1200} height={630} sizes="(max-width:760px) 100vw, 720px" priority className="article-cover" />
      )}
      <div className="prose-content" dangerouslySetInnerHTML={{ __html: renderMarkdown(thought.bodyMd) }} />
    </article>
  );
}
