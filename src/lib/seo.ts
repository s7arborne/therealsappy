import type { Metadata } from "next";

/** The list pages, with the text used for search results and share images. */
export const PAGES = {
  updates: { title: "Updates", description: "What I've been up to lately." },
  projects: { title: "Projects", description: "Things I've designed and built." },
  games: { title: "Games", description: "What I'm playing, and everything I've played." },
  thoughts: { title: "Thoughts", description: "Notes on what I'm learning, building, and obsessing over." },
  watched: { title: "Watched", description: "Films and shows I've been watching lately." },
  photos: { title: "Photos", description: "Pictures I've taken." },
  wallpapers: { title: "Wallpapers", description: "Backgrounds for desktop and phone." },
  food: { title: "Food", description: "Places I've eaten at, and places I want to." },
  music: { title: "Music", description: "Playlists and songs I have on repeat." },
  apps: { title: "Apps", description: "Apps I use and would install first." },
  portfolio: { title: "Portfolio", description: "Selected work and experience." },
};

export type PageKey = keyof typeof PAGES;

type ShareImage = string | { url: string; width: number; height: number; alt?: string };

interface PageMeta {
  title: string;
  description?: string;
  path: string;
  /** Falls back to the share image of the section the path is in. */
  image?: ShareImage | null;
  publishedAt?: Date | null;
}

/**
 * Everything search engines and link previews need. Next replaces a parent's `openGraph` whole
 * instead of merging it, so each page has to state all of it.
 */
export function pageMeta({ title, description, path, image, publishedAt }: PageMeta): Metadata {
  const share = image || { url: `/og/${path.split(/[/?]/)[1]}`, width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    alternates: { canonical: path, types: { "application/rss+xml": "/rss.xml" } },
    openGraph: {
      locale: "en_US", siteName: "therealsappy", title, description, url: path, images: [share],
      ...(publishedAt ? { type: "article", publishedTime: publishedAt.toISOString() } : { type: "website" }),
    },
    twitter: { card: "summary_large_image" },
  };
}

export const listMeta = (key: PageKey) => pageMeta({ ...PAGES[key], path: `/${key}` });
