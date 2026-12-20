import "server-only";
import config from "@payload-config";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { draftMode } from "next/headers";
import { getPayload } from "payload";
import { cache } from "react";
import { hasWords, markdownToBody } from "@/cms/editor";
import { readFiles } from "@/cms/files";
import { FAMILY, MEMBERS, POSTS, POST_KINDS, PROJECTS } from "@/cms/options";

/**
 * The site's content, from the CMS (Payload). Pages are prerendered and rebuilt after every publish
 * (cms/collections.ts). In Draft Mode (the CMS's live preview) they read the latest drafts instead.
 *
 * Until the CMS holds the family members (a new database before `npm run seed`), or when no database is
 * set up or it can't be reached on your computer, the site shows the files in content/ instead.
 */

export { wordCount } from "@/cms/editor";

export type Rich = SerializedEditorState | null;
export type Photo = { image: string | null; alt: string; caption?: string };
export type Member = {
  slug: string;
  name: string;
  shortName?: string;
  role?: string;
  location?: string;
  portrait: string | null;
  portraitFocus?: string;
  portraitZoom?: number | null;
  accent: string;
  tone: string;
  lit: number;
  order: number;
  showOnHome: boolean;
  now?: string;
  email?: string;
  links: { label: string; url: string }[];
  experience: { title?: string; org?: string; place?: string; start?: string; end?: string; note?: string }[];
  education: { course?: string; school?: string; years?: string }[];
  skillGroups: { label?: string; items?: string }[];
  certifications: { name?: string; issuer?: string; date?: string }[];
  photos: Photo[];
  bio: Rich;
};
export type Post = {
  slug: string;
  title: string;
  kind: string;
  authors: string[];
  date: string;
  language: string;
  summary: string;
  cover: string | null;
  coverAlt?: string;
  gallery: Photo[];
  body: Rich;
};
export type Project = {
  slug: string;
  title: string;
  member: string;
  year?: string;
  summary?: string;
  link?: string;
  image: string | null;
  imageAlt?: string;
  featured: boolean;
  body: Rich;
};
export type Family = {
  name: string;
  intro?: string;
  heroPhoto: string | null;
  heroPhotoAlt?: string;
  places?: string;
  gallery: (Photo & { where?: string })[];
};
type Data = { members: Member[]; posts: Post[]; projects: Project[]; family: Family | null };

type Doc = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");
const list = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
/** An upload field: the populated picture's address, or a plain path from the content files. */
const url = (v: unknown): string | null => (typeof v === "string" ? v || null : v && typeof v === "object" ? ((v as Doc).url as string) ?? null : null);
const photos = (v: unknown) => list<Doc>(v).map((p) => ({ ...p, image: url(p.image), alt: str(p.alt), caption: opt(p.caption) }));
/** Optional text: absent when empty. */
const opt = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
const day = (v: unknown) => str(v).slice(0, 10);
const rich = (v: unknown): Rich => (hasWords(v as Rich) ? (v as Rich) : null);

function toMember(d: Doc): Member {
  return {
    ...(d as unknown as Member),
    slug: str(d.slug),
    name: str(d.name),
    shortName: opt(d.shortName),
    role: opt(d.role),
    location: opt(d.location),
    now: opt(d.now),
    email: opt(d.email),
    portraitFocus: opt(d.portraitFocus),
    portraitZoom: typeof d.portraitZoom === "number" ? d.portraitZoom : undefined,
    portrait: url(d.portrait),
    accent: str(d.accent) || "cobalt",
    tone: str(d.tone) || "light",
    lit: Number(d.lit ?? 0),
    order: Number(d.order ?? 10),
    showOnHome: d.showOnHome !== false,
    links: list<Doc>(d.links).map((l) => ({ label: str(l.label), url: str(l.url) })),
    experience: list(d.experience),
    education: list(d.education),
    skillGroups: list(d.skillGroups),
    certifications: list(d.certifications),
    photos: photos(d.photos),
    bio: rich(d.bio),
  };
}

function toPost(d: Doc, slugOf: (v: unknown) => string): Post {
  return {
    slug: str(d.slug),
    title: str(d.title),
    kind: str(d.kind) || "essay",
    authors: list(d.authors).map(slugOf).filter(Boolean),
    date: day(d.date),
    language: str(d.language) || "en",
    summary: str(d.summary),
    cover: url(d.cover),
    coverAlt: opt(d.coverAlt),
    gallery: photos(d.gallery),
    body: rich(d.body),
  };
}

function toProject(d: Doc, slugOf: (v: unknown) => string): Project {
  return {
    slug: str(d.slug),
    title: str(d.title),
    member: slugOf(d.member),
    year: opt(d.year),
    summary: opt(d.summary),
    link: opt(d.link),
    image: url(d.image),
    imageAlt: opt(d.imageAlt),
    featured: Boolean(d.featured),
    body: rich(d.body),
  };
}

function toFamily(d: Doc): Family {
  return {
    name: str(d.name) || "Nifa",
    intro: opt(d.intro),
    heroPhoto: url(d.heroPhoto),
    heroPhotoAlt: opt(d.heroPhotoAlt),
    places: opt(d.places),
    gallery: photos(d.gallery).map((g) => ({ ...g, where: opt((g as Doc).where) })),
  };
}

async function fromCms(draft: boolean): Promise<Data | null> {
  const payload = await getPayload({ config });
  const live = draft ? {} : { where: { _status: { equals: "published" } } };
  const common = { depth: 1, draft, pagination: false, limit: 0, ...live } as const;
  const [members, posts, projects, family] = await Promise.all([
    payload.find({ collection: MEMBERS as never, sort: "order", ...common }),
    payload.find({ collection: POSTS as never, sort: "-date", ...common }),
    payload.find({ collection: PROJECTS as never, ...common }),
    payload.findGlobal({ slug: FAMILY as never, depth: 1, draft }),
  ]);
  if (members.docs.length === 0) return null; // not filled yet: npm run seed
  const byId = new Map((members.docs as Doc[]).map((m) => [m.id, str(m.slug)]));
  const slugOf = (v: unknown) => (v && typeof v === "object" ? str((v as Doc).slug) : byId.get(v) ?? "");
  return {
    members: (members.docs as Doc[]).map(toMember),
    posts: (posts.docs as Doc[]).map((p) => toPost(p, slugOf)),
    projects: (projects.docs as Doc[]).map((p) => toProject(p, slugOf)),
    family: toFamily(family as Doc),
  };
}

async function fromFiles(): Promise<Data> {
  const files = await readFiles();
  const cfg = await config;
  const body = async (md: string, lines = false) => rich(md ? await markdownToBody(cfg, md, { lines }) : null);
  const same = (v: unknown) => str(v);
  return {
    members: await Promise.all(files.members.map(async (f) => toMember({ ...f.data, slug: f.slug, bio: await body(f.markdown) }))),
    posts: await Promise.all(
      files.posts.filter((f) => !f.data.draft).map(async (f) => toPost({ ...f.data, slug: f.slug, body: await body(f.markdown, f.data.kind === "poem") }, same)),
    ),
    projects: await Promise.all(files.projects.map(async (f) => toProject({ ...f.data, slug: f.slug, body: await body(f.markdown) }, same))),
    family: toFamily(files.family),
  };
}

async function isDraft() {
  try {
    return (await draftMode()).isEnabled;
  } catch {
    return false; // outside a request, e.g. generateStaticParams
  }
}

/** Everything, once per request. */
const load = cache(async (draft: boolean): Promise<Data> => {
  let data: Data | null = null;
  try {
    if (process.env.DATABASE_URL) data = await fromCms(draft);
    if (!data && process.env.DATABASE_URL) console.warn("[cms] no family members in the CMS yet: showing content/ files (run npm run seed)");
  } catch (e) {
    // Live, a database error must not quietly replace the site with the old files: throwing keeps the
    // last good page (Next.js serves it while a rebuild fails) and fails a build loudly.
    if (process.env.NODE_ENV === "production" && process.env.DATABASE_URL) throw e;
    console.warn(`[cms] showing content/ files (${(e as Error).message.split("\n")[0]})`);
  }
  data ??= await fromFiles();
  data.members.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  data.posts.sort((a, b) => b.date.localeCompare(a.date));
  return data;
});

const data = async () => load(await isDraft());

export async function getMembers(): Promise<Member[]> {
  return (await data()).members;
}

export async function getMember(slug: string): Promise<Member | null> {
  return (await getMembers()).find((m) => m.slug === slug) ?? null;
}

export async function getPosts(): Promise<Post[]> {
  return (await data()).posts;
}

export async function getPost(slug: string): Promise<Post | null> {
  return (await getPosts()).find((p) => p.slug === slug) ?? null;
}

export async function getProjects(member?: string): Promise<Project[]> {
  return (await data()).projects
    .filter((p) => !member || p.member === member)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || (b.year ?? "").localeCompare(a.year ?? "") || a.slug.localeCompare(b.slug));
}

export async function getFamily(): Promise<Family | null> {
  return (await data()).family;
}

export function kindLabel(kind: string) {
  return POST_KINDS.find((k) => k.value === kind)?.label ?? kind;
}

export function formatDate(iso: string | undefined, opts: Intl.DateTimeFormatOptions = {}) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", ...opts }).format(
    new Date(`${iso.slice(0, 10)}T00:00:00`),
  );
}

export function byline(authors: readonly (string)[], members: Member[]) {
  const names = authors
    .map((slug) => members.find((m) => m.slug === slug))
    .filter((m): m is Member => Boolean(m))
    .map((m) => m.shortName || m.name);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");
}

export function writingRows(posts: Post[], members: Member[]) {
  return posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    summary: p.summary ?? "",
    kind: p.kind,
    kindLabel: kindLabel(p.kind),
    authors: p.authors.filter((a): a is string => Boolean(a)),
    byline: byline(p.authors, members),
    when: formatDate(p.date, { day: undefined, month: "short" }),
    lang: p.language,
  }));
}

/** The letters a member gave the family name, and the rest of their name. */
export function splitName(m: Member) {
  const first = m.shortName || m.name.split(" ")[0];
  const n = Math.max(0, Math.min(m.lit ?? 0, first.length));
  return { lit: first.slice(0, n), rest: first.slice(n), first };
}

export async function getProject(slug: string) {
  return (await getProjects()).find(p => p.slug === slug);
}

/** Albums follow their existing CMS sources, so drafts and publishing stay in sync. */
export async function getAlbums() {
  const { family, members, posts } = await data();
  const albums: { slug: string; title: string; summary?: string; photos: Photo[]; source: string; sourceLabel: string }[] = [
    ...posts.map(post => ({
      slug: `post-${post.slug}`, title: post.title, summary: post.summary,
      photos: post.gallery, source: `/posts/${post.slug}`, sourceLabel: "Read the story",
    })),
    {
      slug: "places", title: "Places", summary: family?.places,
      photos: family?.gallery.filter(p => p.where !== "frame") ?? [], source: "/", sourceLabel: "Our journal",
    },
    {
      slug: "together", title: "Together", summary: "Nisham and Fazna, in the same frame.",
      photos: family?.gallery.filter(p => p.where === "frame") ?? [], source: "/", sourceLabel: "Our journal",
    },
    ...members.map(m => ({
      slug: `by-${m.slug}`, title: m.shortName || m.name, summary: `Photographs from ${m.name}’s portfolio.`,
      photos: m.photos, source: `/${m.slug}`, sourceLabel: "View portfolio",
    })),
  ];
  return albums.map(album => ({
    ...album, photos: album.photos.filter((p): p is Photo & { image: string } => Boolean(p.image)),
  })).filter(album => album.photos.length);
}

export async function getAlbum(slug: string) {
  return (await getAlbums()).find(album => album.slug === slug);
}
