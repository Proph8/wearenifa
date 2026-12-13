import type { CollectionConfig, Field, GlobalConfig, PayloadRequest } from "payload";
import { bodyEditor } from "./editor";
import { ACCENTS, FAMILY, LANGUAGES, MEDIA, MEMBERS, PHOTO_PLACES, POSTS, POST_KINDS, PROJECTS, RESERVED_SLUGS, TONES } from "./options";

/**
 * After a publish, unpublish or delete, every page is rebuilt on its next visit: the site is small,
 * and a post shows up on the home page, the writing list and its authors' pages alike.
 * Draft autosaves never touch the live site. next/cache is imported here, not at the top: the payload
 * CLI (migrations, seed) loads this file outside Next.js, where there is no cache to clear.
 */
const refresh = async ({ doc, previousDoc }: { doc?: { _status?: string }; previousDoc?: { _status?: string } }) => {
  if (doc?._status === "draft" && previousDoc?._status !== "published") return;
  try {
    const { revalidatePath } = await import("next/cache");
    revalidatePath("/", "layout");
  } catch {
    // Outside a Next.js request.
  }
};
const hooks = { afterChange: [refresh], afterDelete: [refresh] };

/** Edits save as a draft about a second after you stop typing; the site changes only on Publish. */
const versions = { drafts: { autosave: { interval: 800 } }, maxPerDoc: 25 };

/**
 * Through the API (/api/...): signed in (a family member, or an AI agent's key) reads everything,
 * drafts included; anyone else reads published content only. The site itself reads through the
 * Local API, which skips these checks.
 */
const publishedOrSignedIn = ({ req }: { req: PayloadRequest }) => (req.user ? true : { _status: { equals: "published" as const } });

/** The live preview pane opens /preview, which turns on Draft Mode for signed-in users and shows the page. */
export const previewUrl = (path: string, req: PayloadRequest) => {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "localhost:3000";
  const proto = req.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}/preview?path=${encodeURIComponent(path)}`;
};

const photo = (name: string, label: string, description?: string): Field => ({
  name,
  label,
  type: "upload",
  relationTo: MEDIA,
  admin: description ? { description } : undefined,
});

const slugField = (description: string, validate?: (v: string) => true | string): Field => ({
  name: "slug",
  label: "Web address",
  type: "text",
  required: true,
  unique: true,
  index: true,
  admin: { position: "sidebar", description },
  validate: (value: unknown) => {
    const v = String(value ?? "");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)) return "Lowercase letters and numbers, joined by hyphens.";
    return validate ? validate(v) : true;
  },
});

const photoRows = (name: string, label: string, extra: Field[] = []): Field => ({
  name,
  label,
  type: "array",
  labels: { singular: "Photo", plural: "Photos" },
  fields: [
    photo("image", "Photo"),
    { name: "alt", label: "Describe the photo", type: "text", required: true },
    { name: "caption", label: "Caption", type: "text" },
    ...extra,
  ],
});

export const Users: CollectionConfig = {
  slug: "users",
  auth: true,
  labels: { singular: "Editor", plural: "Editors" },
  admin: { useAsTitle: "email", group: "Admin", description: "People who can sign in here and post." },
  fields: [{ name: "name", type: "text" }],
};

export const Media: CollectionConfig = {
  slug: MEDIA,
  labels: { singular: "Picture", plural: "Pictures" },
  admin: { group: "Library", useAsTitle: "filename", description: "Every photo on the site. Upload here or straight from a post or profile." },
  access: { read: () => true },
  upload: { mimeTypes: ["image/*"], staticDir: "media", focalPoint: true },
  fields: [{ name: "alt", label: "Describe the picture", type: "text", admin: { description: "Optional here: each place a photo is used asks for its own description." } }],
};

export const Members: CollectionConfig = {
  slug: MEMBERS,
  labels: { singular: "Family member", plural: "Family members" },
  admin: {
    group: "People",
    useAsTitle: "name",
    defaultColumns: ["name", "role", "slug", "_status"],
    description: "Each member gets a page at /<web address> and a one-page CV. Empty sections are hidden.",
    livePreview: { url: ({ data, req }) => previewUrl(`/${data?.slug ?? ""}`, req) },
  },
  access: { read: publishedOrSignedIn },
  defaultSort: "order",
  versions,
  hooks,
  fields: [
    { name: "name", label: "Full name", type: "text", required: true },
    slugField("Their page lives at /<this>. Keep it short, e.g. fazna.", (v) => (RESERVED_SLUGS.has(v) ? `"${v}" is used by the site itself.` : true)),
    { name: "shortName", label: "Short name", type: "text", admin: { description: "Used in bylines, e.g. Fazna" } },
    { name: "role", label: "Role, one line", type: "text", admin: { description: "e.g. AI SME at MediaMint" } },
    { name: "location", label: "Home town or city", type: "text" },
    {
      type: "row",
      fields: [
        { name: "accent", label: "Their colour", type: "select", options: [...ACCENTS], defaultValue: "cobalt", admin: { description: "Links and highlights on their pages." } },
        { name: "tone", label: "Their page tone", type: "select", options: [...TONES], defaultValue: "light" },
      ],
    },
    photo("portrait", "Portrait", "A photo of this person; upright crops work best."),
    {
      type: "row",
      fields: [
        { name: "portraitFocus", label: "Which part of the portrait to keep", type: "text", defaultValue: "50%", admin: { description: "50% is the middle, 20% keeps the left side, 80% the right." } },
        { name: "portraitZoom", label: "Zoom into the portrait", type: "number", defaultValue: 1, min: 1, max: 3, admin: { step: 0.1, description: "1 shows the whole photo; 1.6 crops in closer." } },
      ],
    },
    { name: "now", label: "What they're doing now", type: "textarea" },
    { name: "bio", label: "About", type: "richText", editor: bodyEditor(), admin: { description: "Written in the first person; set as a short letter signed with their name." } },
    { name: "links", type: "array", labels: { singular: "Link", plural: "Links" }, fields: [
      { type: "row", fields: [{ name: "label", type: "text", required: true }, { name: "url", label: "Link", type: "text", required: true }] },
    ] },
    { name: "experience", label: "Path (newest first)", type: "array", labels: { singular: "Role", plural: "Path" }, fields: [
      { type: "row", fields: [{ name: "title", type: "text" }, { name: "org", label: "Organisation", type: "text" }, { name: "place", type: "text" }] },
      { type: "row", fields: [{ name: "start", type: "text", admin: { description: "e.g. Apr 2023" } }, { name: "end", type: "text", admin: { description: "Leave empty if current" } }] },
      { name: "note", type: "textarea" },
    ] },
    { name: "education", type: "array", labels: { singular: "Course", plural: "Education" }, fields: [
      { type: "row", fields: [{ name: "course", type: "text" }, { name: "school", type: "text" }, { name: "years", type: "text" }] },
    ] },
    { name: "skillGroups", label: "Skills", type: "array", labels: { singular: "Group", plural: "Skills" }, fields: [
      { name: "label", label: "Group", type: "text" },
      { name: "items", label: "Skills, comma separated", type: "text" },
    ] },
    { name: "certifications", type: "array", labels: { singular: "Certificate", plural: "Certifications" }, fields: [
      { type: "row", fields: [{ name: "name", type: "text" }, { name: "issuer", type: "text" }, { name: "date", type: "text" }] },
    ] },
    photoRows("photos", "Photos on their page"),
    { name: "email", label: "Email for the CV", type: "email", admin: { position: "sidebar", description: "Optional. Shown on the printable CV only." } },
    { name: "lit", label: "Letters of their name in the family name", type: "number", defaultValue: 0, admin: { position: "sidebar", description: "Nisham gives 2 (Ni), Fazna gives 2 (Fa). 0 if not part of it." } },
    { name: "order", label: "Order on the home page", type: "number", defaultValue: 10, admin: { position: "sidebar" } },
    { name: "showOnHome", label: "Show on the home page", type: "checkbox", defaultValue: true, admin: { position: "sidebar" } },
  ],
};

export const Projects: CollectionConfig = {
  slug: PROJECTS,
  labels: { singular: "Work or project", plural: "Work & projects" },
  admin: {
    group: "People",
    useAsTitle: "title",
    defaultColumns: ["title", "member", "year", "_status"],
    description: "Listed under Work on the person's page; featured ones come first.",
    livePreview: {
      url: async ({ data, req }) => {
        const id = typeof data?.member === "object" ? data.member?.id : data?.member;
        const m = id ? await req.payload.findByID({ collection: MEMBERS, id, depth: 0, draft: true, req }).catch(() => null) : null;
        return previewUrl(`/${(m as { slug?: string } | null)?.slug ?? ""}`, req);
      },
    },
  },
  access: { read: publishedOrSignedIn },
  versions,
  hooks,
  fields: [
    { name: "title", type: "text", required: true },
    { name: "summary", label: "One-line summary", type: "textarea" },
    { name: "body", label: "Details", type: "richText", editor: bodyEditor() },
    photo("image", "Picture (optional)"),
    { name: "imageAlt", label: "Describe the picture", type: "text" },
    { name: "link", label: "Link (optional)", type: "text" },
    slugField("A short id for this project, e.g. novapulse."),
    { name: "member", label: "Whose work", type: "relationship", relationTo: MEMBERS, required: true, admin: { position: "sidebar" } },
    { name: "year", type: "text", admin: { position: "sidebar" } },
    { name: "featured", label: "Feature at the top of their page", type: "checkbox", defaultValue: false, admin: { position: "sidebar" } },
  ],
};

export const Posts: CollectionConfig = {
  slug: POSTS,
  labels: { singular: "Post", plural: "Posts" },
  admin: {
    group: "Writing",
    useAsTitle: "title",
    defaultColumns: ["title", "kind", "date", "_status"],
    description: "Essays, articles, blog posts, poems, photos and notes at /posts/<web address>. Only published posts show on the site.",
    livePreview: { url: ({ data, req }) => previewUrl(`/posts/${data?.slug ?? ""}`, req) },
  },
  access: { read: publishedOrSignedIn },
  defaultSort: "-date",
  versions,
  hooks,
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "summary",
      label: "Short summary",
      type: "textarea",
      required: true,
      maxLength: 160,
      admin: { description: "Shown in lists, in link previews and to search engines. One or two sentences, under 160 characters." },
    },
    {
      name: "body",
      label: "Text",
      type: "richText",
      editor: bodyEditor(),
      admin: { description: "Poems: Shift+Enter for a new line, Enter for a new stanza." },
    },
    photo("cover", "Cover picture (optional)"),
    { name: "coverAlt", label: "Describe the cover picture", type: "text", admin: { description: "Needed whenever there is a cover." } },
    photoRows("gallery", "Photos"),
    slugField("The page address: /posts/<this>. Lowercase words joined by hyphens."),
    { name: "kind", label: "What is it?", type: "select", options: [...POST_KINDS], defaultValue: "essay", required: true, admin: { position: "sidebar" } },
    { name: "authors", label: "Written by", type: "relationship", relationTo: MEMBERS, hasMany: true, required: true, minRows: 1, admin: { position: "sidebar" } },
    { name: "date", type: "date", required: true, defaultValue: () => new Date().toISOString(), admin: { position: "sidebar", date: { pickerAppearance: "dayOnly", displayFormat: "d MMM yyyy" } } },
    { name: "language", type: "select", options: [...LANGUAGES], defaultValue: "en", admin: { position: "sidebar" } },
  ],
};

export const Family: GlobalConfig = {
  slug: FAMILY,
  label: "Family home page",
  admin: { group: "Home", livePreview: { url: ({ req }) => previewUrl("/", req) } },
  access: { read: publishedOrSignedIn },
  versions: { drafts: { autosave: { interval: 800 } }, max: 25 },
  hooks: { afterChange: [refresh] },
  fields: [
    { name: "name", label: "Family name, as shown at the top", type: "text", defaultValue: "Nifa" },
    { name: "intro", label: "One-paragraph introduction", type: "textarea", maxLength: 320 },
    photo("heroPhoto", "Main family photo", "Wide, landscape photo of the family."),
    { name: "heroPhotoAlt", label: "Describe the main photo", type: "text", admin: { description: "Say who is in it and where. Read out by screen readers and used by search engines." } },
    { name: "places", label: "Sentence over the photos of where you're from", type: "textarea", admin: { description: "Three short lines at most." } },
    photoRows("gallery", "Home page photos", [
      { name: "where", label: "Where it appears", type: "select", options: [...PHOTO_PLACES], defaultValue: "frame" },
    ]),
  ],
};
