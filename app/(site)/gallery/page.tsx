import Image from "next/image";
import Link from "next/link";
import { getAlbums } from "@/lib/content";
import { ArrowUpRight } from "@/components/Icons";
import styles from "./gallery.module.css";

export const metadata = {
  title: "Gallery",
  description: "Photo albums from Nisham and Fazna’s life together, travels and individual portfolios.",
  alternates: { canonical: "/gallery" },
  openGraph: { url: "/gallery", title: "Gallery · Nifa" },
};

export default async function Gallery() {
  const albums = await getAlbums();
  return (
    <section className="container section-tight">
      <header className="archive-head">
        <h1 className="hero-title">Photo <em>albums</em></h1>
        <p className="lead">Places we’ve been and moments we want to keep.</p>
      </header>
      <div className={styles.grid}>
        {albums.map(({ slug, title, photos }) => (
          <Link href={`/gallery/${slug}`} key={slug}>
            <div className="media"><Image src={photos[0].image} alt={photos[0].alt} fill sizes="(max-width:760px) 92vw, 400px" /></div>
            <h2 className="subtitle">{title} <ArrowUpRight /></h2>
            <span className="meta">{photos.length} {photos.length === 1 ? "photo" : "photos"}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
