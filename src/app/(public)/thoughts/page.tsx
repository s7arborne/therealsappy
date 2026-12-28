import Image from "next/image";
import Link from "next/link";
import { PenLine, Rss } from "lucide-react";
import type { Thought } from "@prisma/client";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { FilterTabs } from "@/components/public/FilterTabs";
import { PageHeader } from "@/components/public/PageHeader";
import { SectionEntry } from "@/components/public/SectionEntry";
import { getPublishedThoughts } from "@/lib/content";
import { formatDay, formatMonth } from "@/lib/dates";
import { renderMarkdown } from "@/lib/markdown";
import { excerpt, readingMinutes, THOUGHT_TYPES } from "@/lib/thoughts";

export const metadata: Metadata = {
  title: "Thoughts",
  description: "Notes on what I'm learning, building, and obsessing over.",
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
};

function BlogEntry({ post }: { post: Thought }) {
  return (
    <SectionEntry
      meta={post.publishedAt ? formatMonth(post.publishedAt) : undefined}
      title={post.title}
      description={excerpt(post.bodyMd)}
      tag={post.topic || undefined}
      footer={<span className="entry-note">{readingMinutes(post.bodyMd)} min read</span>}
      thumb={post.imageUrl
        ? <Image src={post.imageUrl} alt="" width={56} height={56} style={{ width: 56, height: 56, borderRadius: 6, objectFit: "cover" }} />
        : undefined}
      href={`/thoughts/${post.slug}`} />
  );
}

/** Journal entries read in place. Only long ones, or ones with pictures, continue on their own page. */
function JournalEntry({ entry }: { entry: Thought }) {
  const href = `/thoughts/${entry.slug}`;
  const day = entry.publishedAt ? formatDay(entry.publishedAt) : "Undated";
  const long = entry.bodyMd.length > 900 || entry.bodyMd.includes("![");
  return (
    <article className="entry">
      <div className="entry-meta"><Link href={href} className="journal-date">{day}</Link></div>
      <div className="entry-card">
        {(entry.title || entry.topic) && (
          <div className="entry-head journal-head">
            {entry.title && <h2 className="entry-title"><Link href={href}>{entry.title}</Link></h2>}
            {entry.topic && <span className="entry-tag">{entry.topic}</span>}
          </div>
        )}
        {long
          ? <><p className="entry-desc" style={{ marginTop: 0 }}>{excerpt(entry.bodyMd, 400)}</p><Link href={href} className="review-link">Read the full entry →</Link></>
          : <div className="prose-content journal-text" dangerouslySetInnerHTML={{ __html: renderMarkdown(entry.bodyMd) }} />}
      </div>
    </article>
  );
}

export default async function ThoughtsPage({ searchParams }: { searchParams: Promise<{ type?: string | string[] }> }) {
  const [query, all] = await Promise.all([searchParams, getPublishedThoughts()]);
  const type = THOUGHT_TYPES.find(t => t.key === query.type);
  const shown = type ? all.filter(t => t.type === type.key) : all;

  return (
    <div className="section-page">
      <div className="section-head">
        <PageHeader title="Thoughts" intro="Notes on what I'm learning, building, and obsessing over — hobbies included." />
        <div className="tabs-row">
          <FilterTabs label="Type" tabs={[
            { label: "All", href: "/thoughts", active: !type },
            ...THOUGHT_TYPES.map(t => ({ label: t.label, href: `/thoughts?type=${t.key}`, active: t === type })),
          ]} />
          <a href="/rss.xml" className="wallpaper-download"><Rss size={15} strokeWidth={1.7} aria-hidden /><span>RSS</span></a>
        </div>
        {shown.length === 0 && (
          <EmptyState icon={PenLine} title={type?.key === "journal" ? "No journal entries yet" : "No posts yet"}>{"They'll show up here once they're published."}</EmptyState>
        )}
      </div>
      <div className="entry-list">
        {shown.map(t => (t.type === "journal" ? <JournalEntry key={t.id} entry={t} /> : <BlogEntry key={t.id} post={t} />))}
      </div>
    </div>
  );
}
