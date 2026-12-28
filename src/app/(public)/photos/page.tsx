import { Camera } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/public/EmptyState";
import { FilterTabs } from "@/components/public/FilterTabs";
import { PageHeader } from "@/components/public/PageHeader";
import { PhotoGallery } from "@/components/public/PhotoGallery";
import { getAlbums, getPhoto, getPhotos } from "@/lib/content";
import { formatDay } from "@/lib/dates";
import { listMeta, pageMeta } from "@/lib/seo";

interface Props { searchParams: Promise<{ album?: string | string[]; photo?: string | string[] }>; }

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const id = one((await searchParams).photo);
  const photo = id ? await getPhoto(id) : null;
  if (!photo) return listMeta("photos");
  const title = photo.caption || photo.alt || "Photo";
  const { displayUrl: url, width, height } = photo.media;
  const about = [photo.location, photo.takenAt && formatDay(photo.takenAt)].filter(Boolean).join(" · ");
  return pageMeta({ title, description: about || undefined, path: `/photos?photo=${photo.id}`, image: { url, width, height, alt: photo.alt || title } });
}

export default async function PhotosPage({ searchParams }: Props) {
  const slug = one((await searchParams).album);
  const [albums, all] = await Promise.all([getAlbums(), getPhotos()]);
  const album = albums.find(a => a.slug === slug);
  const photos = album ? all.filter(p => p.albumId === album.id) : all;

  return (
    <div>
      <PageHeader title="Photos" intro="Pictures I've taken." />
      {albums.length > 0 && (
        <FilterTabs label="Albums" tabs={[
          { label: "All", href: "/photos", active: !album },
          ...albums.map(a => ({ label: a.title, href: `/photos?album=${a.slug}`, active: a === album })),
        ]} />
      )}
      {photos.length === 0
        ? <EmptyState icon={Camera} title="No photos yet">{"They'll show up here once they're published."}</EmptyState>
        : <PhotoGallery photos={photos.map(({ id, media, caption, alt, location, takenAt }) => {
            const meta = [location, takenAt && formatDay(takenAt)].filter(Boolean).join(" · ");
            return {
              id, src: media.displayUrl, thumb: media.thumbUrl, blur: media.blur, width: media.width, height: media.height,
              alt: alt || caption || "Photo",
              caption: caption || meta ? <>{caption && <span className="lightbox-title">{caption}</span>}{meta}</> : undefined,
            };
          })} />}
    </div>
  );
}
