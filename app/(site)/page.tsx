import type { Metadata } from "next";
import Image from "next/image";
import { brandUrl } from "@/lib/brand.mjs";
import Link from "next/link";
import Cover from "./Cover";
import { ArrowRight, ArrowUpRight } from "@/components/Icons";
import ProjectList from "@/components/ProjectList";
import WritingList from "@/components/WritingList";
import { getFamily, getMembers, getPosts, getProjects, writingRows } from "@/lib/content";
import styles from "./home.module.css";

const images = [{
  url: brandUrl("nifa.png"), type: "image/png", width: 1200, height: 630,
  alt: "Nifa — Nisham and Fazna. Life, work and writing.",
}];

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { siteName: "Nifa", type: "website", locale: "en_IN", url: "/", images },
  twitter: { card: "summary_large_image", images },
};

export default async function Home() {
  const [family, members, posts, projects] = await Promise.all([getFamily(), getMembers(), getPosts(), getProjects()]);
  const name = family?.name || "Nifa";
  const people = members.filter((m) => m.showOnHome);
  const shots = family?.gallery.filter((g) => g.image) ?? [];

  const site = process.env.SITE_URL ?? "https://www.wearenifa.com";
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: family?.name ?? "Nifa",
    url: `${site}/`,
    description: family?.intro,
    inLanguage: "en",
    author: members.map((m) => ({ "@type": "Person", name: m.name, jobTitle: m.role, url: `${site}/${m.slug}` })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(website).replace(/</g, "\\u003c") }} />
      <Cover>
        <div className={styles.center}>
          <span className={styles.kicker}>We are</span>
          <h1 id="hero" aria-label={name} className={styles.name}><span>{name.slice(0,2)}</span><em>{name.slice(2)}</em></h1>
          <p>A shared journal of our life, work &amp; writing.</p>
          <div className={styles.profiles}>
            {people.map(m => (
              <Link key={m.slug} href={`/${m.slug}`}>
                {m.portrait && <Image src={m.portrait} width={38} height={38} alt="" />}
                {m.shortName || m.name} <ArrowUpRight />
              </Link>
            ))}
          </div>
        </div>
      </Cover>

      <section id="journal" className={`container section ${styles.intro}`}>
        {family?.heroPhoto && <figure className={styles.print}>
          <div className="media"><Image src={family.heroPhoto} alt={family.heroPhotoAlt ?? ""} fill sizes="(max-width:760px) 88vw, 550px" /></div>
          <figcaption>Nisham &amp; Fazna</figcaption>
        </figure>}
        <div>
          <h2 className="title">Two people.<br/><em>One name.</em></h2>
          <p className="lead">{family?.intro}</p>
          {people.map(m => <Link key={m.slug} className={styles.person} href={`/${m.slug}`}>
            <span>{m.name}<small>{m.role}</small></span><ArrowUpRight />
          </Link>)}
        </div>
      </section>

      <section className="band section">
        <div className="container">
          <div className="section-head">
            <h2 className="title">Latest <em>writing</em></h2>
            <Link href="/posts" className="link">All writing <ArrowRight /></Link>
          </div>
          <WritingList rows={writingRows(posts.slice(0,5), members)} people={[]} kinds={[]} />
        </div>
      </section>

      {projects.length > 0 && <section className="container section">
        <div className="section-head">
          <h2 className="title">Selected <em>work</em></h2>
          <Link href="/work" className="link">All work <ArrowRight /></Link>
        </div>
        <ProjectList projects={projects.slice(0,2)} members={members} />
      </section>}

      {shots.length > 0 && <section className={`section ${styles.gallery}`}>
        <div className="container">
          <div className="section-head">
            <h2 className="title">Through our <em>lens</em></h2>
            <Link href="/gallery" className="link">Full gallery <ArrowRight /></Link>
          </div>
          <div className={styles.strip}>
            {shots.slice(0,4).map((shot,i) => (
              <Link className={styles.print} key={i} href={shot.where === "frame" ? "/gallery/together" : "/gallery/places"}>
                <div className="media"><Image src={shot.image!} alt={shot.alt} fill sizes="(max-width:760px) 48vw, 310px" /></div>
                {shot.caption}
              </Link>
            ))}
          </div>
        </div>
      </section>}
    </>
  );
}
