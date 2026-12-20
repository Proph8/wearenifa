import Link from "next/link";
import { notFound } from "next/navigation";
import { getAlbum, getAlbums } from "@/lib/content";
import { CopyLink, Share } from "@/components/ShareActions";
import Album from "./Album";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getAlbums()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const album = await getAlbum((await params).slug);
  if (!album) return {};
  const url = `/gallery/${album.slug}`;
  const title = `${album.title} · Photo album`;
  return {
    title, description: album.summary,
    alternates: { canonical: url },
    openGraph: { url, title, description: album.summary },
  };
}

export default async function AlbumPage({ params }: Props) {
  const album = await getAlbum((await params).slug);
  if (!album) notFound();
  const site = process.env.SITE_URL ?? "https://www.wearenifa.com";
  const schema = {
    "@context": "https://schema.org", "@type": "ImageGallery",
    name: album.title, description: album.summary, url: `${site}/gallery/${album.slug}`,
    image: album.photos.map(p => ({ "@type": "ImageObject", contentUrl: new URL(p.image, site).href, caption: p.caption || p.alt })),
  };
  return (
    <article className="container section-tight">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className="archive-head">
        <Link className="eyebrow" href="/gallery">← All albums</Link>
        <h1 className="hero-title">{album.title}</h1>
        <p className="lead">{album.summary}</p>
        <div className="share">
          <Link href={album.source} className="btn">{album.sourceLabel} ↗</Link>
          <CopyLink /><Share />
        </div>
      </header>
      <Album photos={album.photos} />
    </article>
  );
}
