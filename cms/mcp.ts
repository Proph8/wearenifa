import { mcpPlugin } from "@payloadcms/plugin-mcp";
import type { PayloadRequest } from "payload";
import { z } from "zod/v3";
import { markdownToBody } from "./editor";
import { FAMILY, MEDIA, MEMBERS, POSTS, PROJECTS } from "./options";

/**
 * MCP: a family member connects their own agent (Claude Code, Codex, Claude Desktop…) to /api/mcp with
 * an API key made in Admin > MCP > API Keys. The key belongs to a user and ticks what the agent may read
 * and change.
 *
 * Agents only ever save drafts. Payload's own create/update tools publish when the agent leaves out
 * `draft`, and a hook cannot tell the two apart, so they are switched off (overrideAuth below) and
 * replaced by tools that always save a draft. A person checks it in Live Preview and publishes.
 * Long texts are sent as Markdown and turned into the editor's rich text here.
 */

type Access = Record<string, unknown>;
const camel = (s: string) => s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
const allowed = (req: PayloadRequest, slug: string, op: "create" | "update") => {
  const entry = (req.context.mcpAccess as Access | undefined)?.[camel(slug)] as Record<string, boolean> | undefined;
  return Boolean(entry?.[op]);
};

const text = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const fail = (e: unknown) => text(`Not saved: ${e instanceof Error ? e.message : String(e)}`);

const rules =
  "Rules: this is a family's personal site; never invent facts, dates, places, quotes or achievements about the family. Write in the author's own voice and keep their spelling. Pictures are ids from the media library (findMedia); an agent cannot upload new ones.";

/** Changes with Markdown for a rich text field turned into rich text. */
async function withBody(req: PayloadRequest, changes: Record<string, unknown>, field: string, markdown: unknown, lines: boolean) {
  if (typeof markdown !== "string") return changes;
  return { ...changes, [field]: await markdownToBody(req.payload.config, markdown, { lines }) };
}

/** A post is a poem if the changes say so, or (when they don't) if the saved post already is one. */
async function isPoem(req: PayloadRequest, slug: string, id: number | undefined, changes: Record<string, unknown>) {
  if (slug !== POSTS) return false;
  if (typeof changes.kind === "string") return changes.kind === "poem";
  if (!id) return false;
  const doc = await req.payload.findByID({ collection: POSTS as never, id, depth: 0, draft: true, req }).catch(() => null);
  return (doc as { kind?: string } | null)?.kind === "poem";
}

/** Adds (no id) or changes (id) one entry of a collection as a draft. */
function draftTool(opts: { name: string; slug: string; label: string; path: (doc: Record<string, unknown>) => string; body?: { field: string; param: string; hint: string }; describe: string }) {
  const parameters: Record<string, z.ZodTypeAny> = {
    id: z.number().optional().describe(`The ${opts.label}'s id; leave out to add a new one`),
    changes: z.record(z.unknown()).describe("The fields to set, nested as the find tool returns them. A list (array) is replaced whole, so send every item of a list you edit."),
  };
  if (opts.body) parameters[opts.body.param] = z.string().optional().describe(opts.body.hint);
  return {
    name: opts.name,
    description: `${opts.describe} Nothing goes live: a person reviews the draft in the admin and publishes it. To change one, read it first, then pass its id and only the fields you change. ${rules}`,
    parameters,
    handler: async (args: Record<string, unknown>, req: PayloadRequest) => {
      const id = args.id as number | undefined;
      if (!allowed(req, opts.slug, id ? "update" : "create")) return text(`Not saved: this API key may not ${id ? "change" : "add"} ${opts.label}s.`);
      try {
        // Drafts only: an agent can't publish by sending a status.
        let data = Object.fromEntries(Object.entries((args.changes ?? {}) as Record<string, unknown>).filter(([k]) => k !== "_status"));
        if (opts.body) data = await withBody(req, data, opts.body.field, args[opts.body.param], await isPoem(req, opts.slug, id, data));
        const base = { collection: opts.slug as never, draft: true, req, user: req.user, overrideAccess: false } as const;
        const doc = (id
          ? await req.payload.update({ ...base, id, data: data as never })
          : await req.payload.create({ ...base, data: { ...data, _status: "draft" } as never })) as unknown as Record<string, unknown>;
        return text(`Saved a draft of ${opts.label} ${doc.id} (${opts.path(doc)}). It is not live: open /admin/collections/${opts.slug}/${doc.id} to preview and publish.`);
      } catch (e) {
        return fail(e);
      }
    },
  };
}

const tools = [
  draftTool({
    name: "savePostDraft",
    slug: POSTS,
    label: "post",
    path: (d) => `/posts/${d.slug}`,
    describe: "Add a piece of writing (essay, article, blog post, poem, photos or note), or change one, as a draft. A new post needs title, slug, summary (under 160 characters), kind, authors (member ids from findMembers) and date.",
    body: { field: "body", param: "bodyMarkdown", hint: "The text in Markdown. For poems, one line per line and an empty line between stanzas." },
  }),
  draftTool({
    name: "saveMemberDraft",
    slug: MEMBERS,
    label: "family member",
    path: (d) => `/${d.slug}`,
    describe: "Change a family member's profile (role, now, links, path, education, skills, certificates, photos), or add a member, as a draft.",
    body: { field: "bio", param: "bioMarkdown", hint: "Their About letter in Markdown, in the first person." },
  }),
  draftTool({
    name: "saveProjectDraft",
    slug: PROJECTS,
    label: "project",
    path: () => "the owner's page",
    describe: "Add a work or project entry for a member, or change one, as a draft. A new one needs title, slug and member (a member id).",
    body: { field: "body", param: "bodyMarkdown", hint: "The details in Markdown." },
  }),
  {
    name: "saveFamilyDraft",
    description: `Change the family home page (family name, introduction, main photo, places sentence, home page photos) as a draft. Read it first (findFamily); send only the fields you change. ${rules}`,
    parameters: { changes: z.record(z.unknown()).describe("The fields to change, nested as findFamily returns them") },
    handler: async (args: Record<string, unknown>, req: PayloadRequest) => {
      if (!allowed(req, FAMILY, "update")) return text("Not saved: this API key may not change the home page.");
      try {
        const { _status, ...changes } = (args.changes ?? {}) as Record<string, unknown>;
        void _status; // drafts only
        await req.payload.updateGlobal({ slug: FAMILY as never, data: changes as never, draft: true, req, user: req.user, overrideAccess: false });
        return text(`Saved a draft of the home page. It is not live: open /admin/globals/${FAMILY} to preview and publish.`);
      } catch (e) {
        return fail(e);
      }
    },
  },
];

const writable = [POSTS, MEMBERS, PROJECTS];

// Typed loosely: the plugin's zod and this project's zod are separate copies, which TypeScript cannot unify.
const options: Record<string, unknown> = {
  userCollection: "users",
  overrideApiKeyCollection: (c: { admin?: Record<string, unknown> }) => ({
    ...c,
    labels: { singular: "API key", plural: "API Keys" },
    admin: {
      ...c.admin,
      description:
        "Each key lets one AI agent (Claude Code, Codex, Claude Desktop…) read the site and save drafts. It can never publish. How to make one and connect an agent: AI agents (MCP) guide, at the bottom of the menu.",
    },
  }),
  collections: {
    [POSTS]: { enabled: { find: true, create: true, update: true, delete: false }, description: "Writing at /posts/<slug>: essays, articles, blog posts, poems, photos and notes. Save changes with savePostDraft." },
    [MEMBERS]: { enabled: { find: true, create: true, update: true, delete: false }, description: "Family members, one page each at /<slug>, plus a CV at /<slug>/cv. Save changes with saveMemberDraft." },
    [PROJECTS]: { enabled: { find: true, create: true, update: true, delete: false }, description: "Work and projects listed on a member's page. Save changes with saveProjectDraft." },
    [MEDIA]: { enabled: { find: true }, description: "The photo library. Use a picture's id in a post's cover or gallery, a member's portrait or photos." },
  },
  globals: {
    [FAMILY]: { enabled: { find: true, update: true }, description: "The family home page. Save changes with saveFamilyDraft." },
  },
  overrideAuth: async (req: PayloadRequest, getDefault: () => Promise<unknown>) => {
    const key = (await getDefault()) as Access;
    req.context.mcpAccess = key;
    // Reading stays as the key allows; writing goes only through the draft tools.
    const settings: Access = { ...key, "payload-mcp-tool": Object.fromEntries(tools.map((t) => [t.name, true])) };
    for (const slug of [...writable, FAMILY]) {
      const k = camel(slug);
      if (key[k] && typeof key[k] === "object") settings[k] = { ...(key[k] as object), create: false, update: false };
    }
    return settings;
  },
  mcp: { tools },
};

export const mcp = () => mcpPlugin(options as never);
