# Nifa — wearenifa.com

The family website of Nisham and Fazna (Ni + fa): essays, articles, blog posts, poems and photos, plus a portfolio page for each of us. Built with Next.js and the Payload CMS: everything is written at **/admin**, stored in a Postgres database (Neon), and photos are kept in Cloudflare R2. AI agents can draft posts too, over MCP (see below).

## Run it on your computer

```bash
npm install
cp .env.example .env.local   # then fill in DATABASE_URL and PAYLOAD_SECRET
npm run dev
```

Open http://localhost:3000; the editor is at http://localhost:3000/admin. Use a Neon **branch** of its own for your computer, never the live database. Without R2 variables, uploaded photos are kept in the `media/` folder.

Without a database the site still runs: it shows the files in `content/` (the content from before the CMS), and only /admin needs the database.

## Setting up the database (once)

1. Create the database (Vercel: Storage → Neon, or neon.tech) and put its **pooled** connection string in `DATABASE_URL`.
2. `npx payload migrate` creates the tables. On Vercel it runs before every build (`npm run build`).
3. `npm run seed` copies the posts, members, projects, home page text and photos from `content/` and `public/media/` into the CMS. It skips anything already there, so it is safe to run again.
4. Open /admin and create the first editor straight away: until someone does, anyone who opens /admin could.

When you change the CMS fields (`cms/collections.ts`), run `npx payload migrate:create <name>` and commit the new file in `migrations/`.

## Who can post

Everyone with an editor account (Admin → Editors). Each person signs in at /admin with their email and password.

## Posting

1. Go to /admin → **Posts → Create new**.
2. Write it, pick what it is (essay, article, blog post, poem, photos or note), who wrote it and the language, add a cover or photos if you like.
3. Changes save as a draft as you type. **Live Preview** shows the page as it will look. **Publish** puts it on the site, which updates within seconds.

Poems: Shift+Enter starts a new line, Enter starts a new stanza.

## AI agents (MCP)

Each of us can connect our own AI agent (Claude Code, Codex, Claude Desktop…) to `/api/mcp`. Agents read everything and save **drafts only**; a person checks the draft in Live Preview and publishes. The step-by-step guide is in the admin under **AI agents (MCP) guide** (/admin/mcp); keys are made under MCP → API Keys.

## Adding a family member

**Family members → Create new**. The "Web address" becomes their page, so `amina` lives at `/amina`. Fill in what applies; empty sections are hidden. They can then be chosen as an author on posts and get their own "Work & projects" entries.

Each person picks **their colour** (cobalt, fern, ocean or amber) and **their page tone** (light or dark). Those carry through their tile on the home page, their profile and their CV. Write the **About** text in the first person; it's set as a short letter signed with their name.

## Sharing a profile

Each person's page is made to be shared as a portfolio: `wearenifa.com/nisham` and `wearenifa.com/fazna` show a name-and-portrait card when pasted into WhatsApp, LinkedIn or iMessage, and `/nisham/cv` and `/fazna/cv` are plain one-page CVs with a **Save as PDF** button.

## Where things live

| What | Where |
| --- | --- |
| CMS fields (posts, members, projects, home page, pictures) | `cms/collections.ts` |
| AI agent tools | `cms/mcp.ts` |
| CMS setup (database, R2, plugins) | `payload.config.ts` |
| Database changes | `migrations/` |
| How pages get their content | `lib/content.ts` |
| Content from before the CMS (fallback and seed) | `content/`, `public/media/` |
| Pages | `app/(site)/` |
| Colours, type and motion | `app/(site)/globals.css` |

Originals you want me to prepare for the site go in `photos-inbox/` (not committed).

## Going live on Vercel

1. Set these in Vercel → Settings → Environment Variables: `SITE_URL` (`https://www.wearenifa.com`), `DATABASE_URL`, `PAYLOAD_SECRET`, and the five `R2_` variables (see `.env.example`).
2. Cloudflare R2: make the bucket public (r2.dev or a custom domain) for `R2_PUBLIC_URL`, and add a CORS rule allowing `PUT` from the site's address, because photos upload from the browser straight to R2.
3. Push. The build first applies any new migrations, then reads the CMS, so the database must be reachable from Vercel's build. Give preview deployments their own Neon branch (the Vercel Neon integration can make one per preview), or a branch's migrations would change the live database.

Old invitation links (`/bride/...`, `/groom/...`) redirect to `/fazna` and `/nisham`, and `/keystatic` goes to `/admin`.

### Homepage share image and icons

Production builds run `scripts/publish-brand.mjs` to publish the homepage card and loop icons to the configured R2 bucket. Local and preview builds serve the files from `public/brand/`. For new artwork, use a new version directory and update `directory` in `lib/brand.mjs`. Older R2 files stay available for cached links. Individual pages keep their own generated share cards.
