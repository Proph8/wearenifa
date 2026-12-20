import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getProjects, getMember, getProject } from "@/lib/content";
import Rich from "@/components/Rich";
import { CopyLink, Share } from "@/components/ShareActions";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProjects()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const p = await getProject((await params).slug);
  if (!p) return {};
  const url = `/work/${p.slug}`;
  return {
    title: p.title, description: p.summary,
    alternates: { canonical: url },
    openGraph: { url, title: p.title, description: p.summary },
  };
}

export default async function ProjectPage({ params }: Props) {
  const p = await getProject((await params).slug);
  if (!p) notFound();
  const author = await getMember(p.member);
  const site = process.env.SITE_URL ?? "https://www.wearenifa.com";
  const schema = {
    "@context": "https://schema.org", "@type": "CreativeWork",
    name: p.title, description: p.summary, url: `${site}/work/${p.slug}`,
    image: p.image ? new URL(p.image, site).href : undefined,
    author: author && { "@type": "Person", name: author.name, url: `${site}/${author.slug}` },
  };
  return (
    <article className="container detail section-tight">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className="archive-head">
        <Link className="eyebrow" href="/work">← All work</Link>
        <h1 className="hero-title">{p.title}</h1>
        <p className="credit">{author && <Link href={`/${author.slug}`}>{author.name}</Link>} {p.year && ` · ${p.year}`}</p>
        <p className="lead">{p.summary}</p>
      </header>
      {p.image && <div className="media"><Image src={p.image} alt={p.imageAlt || p.title} fill sizes="(max-width:760px) 100vw, 760px" /></div>}
      {p.body && <div className="reading"><Rich data={p.body} /></div>}
      <div className="share">
        {p.link && <a className="btn" href={p.link} target="_blank" rel="noopener">Visit project ↗</a>}
        <CopyLink /><Share />
      </div>
    </article>
  );
}
