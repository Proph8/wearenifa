import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import React from "react";
import { ArrowRight } from "@/components/Icons";
import Rich from "@/components/Rich";
import { CopyLink, Share } from "@/components/ShareActions";
import {  formatDate, getMembers, getPost, getPosts, kindLabel, wordCount } from "@/lib/content";
import styles from "./post.module.css";

type Props = { params: Promise<{ slug: string }> };

// Posts published after a deploy get their page on first visit.

export async function generateStaticParams() {
  return (await getPosts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  const members = await getMembers();
  const names = post.authors
    .map((a) => members.find((m) => m.slug === a)?.name)
    .filter((n): n is string => Boolean(n));
  return {
    title: post.title,
    description: post.summary,
    authors: names.map((name) => ({ name })),
    alternates: { canonical: `/posts/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.summary,
      url: `/posts/${post.slug}`,
      publishedTime: post.date ?? undefined,
      authors: names,
      locale: post.language === "ml" ? "ml_IN" : "en_IN",
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.summary },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const [post, members, posts] = await Promise.all([getPost(slug), getMembers(), getPosts()]);
  if (!post) notFound();

  const poem = post.kind === "poem";
  const minutes = Math.max(1, Math.round(wordCount(post.body) / 220));
  const index = posts.findIndex((p) => p.slug === slug);
  const next = posts[index + 1] ?? posts[0];
  const gallery = post.gallery.filter((g) => g.image);

  const site = process.env.SITE_URL ?? "https://www.wearenifa.com";
  const article = {
    "@context": "https://schema.org",
    "@type": post.kind === "poem" ? "CreativeWork" : "BlogPosting",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    inLanguage: post.language,
    url: `${site}/posts/${post.slug}`,
    // The share card's address carries a build hash, so name a real photo instead, or none.
    image: [post.cover, gallery[0]?.image].filter(Boolean).map((u) => new URL(u!, site).href)[0],
    author: post.authors
      .map((a) => members.find((m) => m.slug === a))
      .filter(Boolean)
      .map((m) => ({ "@type": "Person", name: m!.name, url: `${site}/${m!.slug}` })),
    publisher: { "@type": "Organization", name: "Nifa", url: site },
  };

  return (
    <article className="container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article).replace(/</g, "\\u003c") }} />
      <header className={`rise ${styles.head}`}>
        <h1 className="hero-title" lang={post.language} style={{ "--i": 0 } as React.CSSProperties}>
          {post.title}
        </h1>
        <p className="meta credit" style={{ "--i": 1 } as React.CSSProperties}>
          {kindLabel(post.kind)} by {post.authors.map(slug => members.find(m => m.slug === slug)).filter(Boolean).map((author, i) => (
            <React.Fragment key={author!.slug}>{i > 0 && " & "}<Link href={`/${author!.slug}`}>{author!.shortName || author!.name}</Link></React.Fragment>
          ))} · {formatDate(post.date)}
          {!poem && post.kind !== "photos" && ` · ${minutes} min read`}
        </p>
      </header>

      {post.cover && (
        <div className={`media scale-in ${styles.cover}`}>
          <Image src={post.cover} alt={post.coverAlt || post.title} fill priority sizes="(max-width: 1200px) 100vw, 1200px" />
        </div>
      )}

      <div className={styles.body}>
        {post.summary && (
          <p className={`lead ${styles.summary}`} lang={post.language} data-reveal>
            {post.summary}
          </p>
        )}
        <div className={`reading ${poem ? "poem" : ""}`} lang={post.language} data-reveal>
          <Rich data={post.body} />
        </div>
      </div>

      {gallery.length > 0 && (
        <div className={styles.gallery}>
          {gallery.map((g, i) => (
            <figure key={i} data-reveal style={{ "--i": i % 3 } as React.CSSProperties}>
              <div className="media" style={{ aspectRatio: "4 / 5" }}>
                <Image src={g.image!} alt={g.alt} fill sizes="(max-width: 760px) 100vw, 400px" />
              </div>
              {g.caption && <figcaption className="meta" style={{ marginTop: "0.6rem" }}>{g.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}

      <div className="share" style={{ justifyContent: "center", marginBottom: "4rem" }}>
        <CopyLink /><Share />
        {gallery.length > 0 && <Link className="btn" href={`/gallery/post-${post.slug}`}>View album</Link>}
      </div>

      {next && next.slug !== post.slug && (
        <nav className={styles.next} aria-label="Next piece" data-reveal>
          <Link href={`/posts/${next.slug}`} className={`card ${styles.nextCard}`}>
            <span className="meta">Read next · {kindLabel(next.kind)}</span>
            <span className="subtitle" lang={next.language}>
              {next.title}
            </span>
            <span className="link">
              Open <ArrowRight />
            </span>
          </Link>
        </nav>
      )}
    </article>
  );
}
