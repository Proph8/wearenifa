/**
 * Fills the CMS from the content/ files and the photos in public/media: `npm run seed`.
 * Run after the database exists (and R2, if photos should go there). Each member, project, post and
 * picture is added only if it isn't there yet (matched by web address or file name), so a run that
 * stopped halfway can simply be run again. The home page is filled only while it is still empty.
 */
import path from "node:path";
import { getPayload } from "payload";
import config from "../payload.config";
import { markdownToBody } from "../cms/editor";
import { readFiles } from "../cms/files";
import { FAMILY, MEDIA, MEMBERS, POSTS, PROJECTS } from "../cms/options";

type Doc = Record<string, unknown>;

const payload = await getPayload({ config });
/**
 * A fresh context for every call. Payload keeps per-request state on it: the R2 storage plugin sets
 * `skipCloudStorage` there, so sharing one object between calls skipped the upload of every file after the first.
 */
const ctx = () => ({ context: { seed: true } });
const files = await readFiles();
const body = async (md: string, lines = false) => (md.trim() ? markdownToBody(payload.config, md, { lines }) : undefined);

/** The id of the entry with this field value, if there is one (drafts included). */
async function find(collection: string, field: string, value: string): Promise<number | undefined> {
  const { docs } = await payload.find({ collection: collection as never, where: { [field]: { equals: value } }, limit: 1, depth: 0, draft: true });
  return (docs[0] as { id?: number } | undefined)?.id;
}

// Every picture once, keyed by its path in public/.
const media = new Map<string, number>();
async function upload(src: unknown, alt: unknown): Promise<number | undefined> {
  if (typeof src !== "string" || !src) return undefined;
  if (!media.has(src)) {
    let id = await find(MEDIA, "filename", path.basename(src));
    if (!id) {
      const doc = await payload.create({
        collection: MEDIA as never,
        data: { alt: typeof alt === "string" ? alt : "" } as never,
        filePath: path.join(process.cwd(), "public", src),
        ...ctx(),
      });
      id = (doc as { id: number }).id;
      payload.logger.info(`Uploaded ${src}`);
    }
    media.set(src, id);
  }
  return media.get(src);
}
async function photoRows(rows: unknown) {
  const out: Doc[] = [];
  for (const { image, ...r } of (Array.isArray(rows) ? (rows as Doc[]) : []).filter((r) => r.image)) {
    out.push({ ...r, image: await upload(image, r.alt) });
  }
  return out;
}
const published = { _status: "published" } as const;
let added = 0;

const memberIds = new Map<string, number>();
for (const { slug, data, markdown } of files.members) {
  let id = await find(MEMBERS, "slug", slug);
  if (!id) {
    const doc = await payload.create({
      collection: MEMBERS as never,
      data: { ...data, slug, portrait: await upload(data.portrait, data.name), photos: await photoRows(data.photos), bio: await body(markdown), ...published } as never,
      ...ctx(),
    });
    id = (doc as { id: number }).id;
    added++;
    payload.logger.info(`Member ${slug}`);
  }
  memberIds.set(slug, id);
}

for (const { slug, data, markdown } of files.projects) {
  if (await find(PROJECTS, "slug", slug)) continue;
  await payload.create({
    collection: PROJECTS as never,
    data: {
      ...data,
      slug,
      member: memberIds.get(String(data.member)),
      image: await upload(data.image, data.imageAlt),
      link: data.link || undefined,
      body: await body(markdown),
      ...published,
    } as never,
    ...ctx(),
  });
  added++;
  payload.logger.info(`Project ${slug}`);
}

for (const { slug, data, markdown } of files.posts) {
  if (await find(POSTS, "slug", slug)) continue;
  const { draft, ...rest } = data;
  await payload.create({
    collection: POSTS as never,
    data: {
      ...rest,
      slug,
      authors: (Array.isArray(data.authors) ? data.authors : []).map((a) => memberIds.get(String(a))).filter(Boolean),
      date: data.date ? `${data.date}T12:00:00.000Z` : undefined,
      cover: await upload(data.cover, data.coverAlt),
      gallery: await photoRows(data.gallery),
      body: await body(markdown, data.kind === "poem"),
      _status: draft ? "draft" : "published",
    } as never,
    ...ctx(),
  });
  added++;
  payload.logger.info(`Post ${slug}${draft ? " (draft)" : ""}`);
}

const home = (await payload.findGlobal({ slug: FAMILY as never, depth: 0, draft: true })) as Doc;
if (!home.intro && !home.heroPhoto) {
  const f = files.family;
  await payload.updateGlobal({
    slug: FAMILY as never,
    data: { ...f, heroPhoto: await upload(f.heroPhoto, f.heroPhotoAlt), gallery: await photoRows(f.gallery), ...published } as never,
    ...ctx(),
  });
  added++;
  payload.logger.info("Home page");
}

payload.logger.info(added ? `Done: added ${added} entries and ${media.size} pictures.` : "Nothing to add: the CMS already has everything in content/.");
process.exit(0);
