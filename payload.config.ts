import path from "node:path";
import { fileURLToPath } from "node:url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { s3Storage } from "@payloadcms/storage-s3";
import { buildConfig } from "payload";
import sharp from "sharp";
import { Family, Media, Members, Posts, Projects, Users } from "./cms/collections";
import { bodyEditor } from "./cms/editor";
import { mcp } from "./cms/mcp";
import { MEDIA } from "./cms/options";

const dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Photos live in Cloudflare R2 once its variables are set (see .env.example); without them (on your
 * own computer) uploads go to the media/ folder. With R2_PUBLIC_URL the site links straight to the
 * bucket's public address; without it Payload serves each file through /api/media/file/<name>.
 * Uploads go from the browser straight to R2 (clientUploads), past Vercel's 4.5 MB request limit;
 * that needs a CORS rule on the bucket allowing PUT from the site's address.
 */
const r2 = process.env.R2_BUCKET && process.env.R2_ACCOUNT_ID;
const publicUrl = process.env.R2_PUBLIC_URL?.replace(/\/$/, "");

export default buildConfig({
  // No serverURL: the admin works on whatever address it is opened at (wearenifa.com, *.vercel.app, previews).
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
    meta: { titleSuffix: " · Nifa" },
    components: {
      views: { mcpGuide: { Component: "/cms/admin/McpGuide", path: "/mcp" } },
      afterNavLinks: ["/cms/admin/McpNavLink"],
    },
    livePreview: {
      breakpoints: [
        { name: "desktop", label: "Desktop", width: 1440, height: 900 },
        { name: "mobile", label: "Mobile", width: 390, height: 844 },
      ],
    },
  },
  collections: [Posts, Members, Projects, Media, Users],
  globals: [Family],
  editor: bodyEditor(),
  secret: process.env.PAYLOAD_SECRET || "",
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || "" },
    // Migrations run once, before the build (npm run build = payload migrate && next build), never at
    // start-up: there, several build workers or serverless instances would race to run the same one.
    migrationDir: path.resolve(dirname, "migrations"),
  }),
  sharp,
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  plugins: [
    s3Storage({
      enabled: Boolean(r2),
      // The storage fields (prefix) exist even while R2 is off, so the database schema is the same everywhere.
      alwaysInsertFields: true,
      bucket: process.env.R2_BUCKET ?? "",
      clientUploads: true,
      collections: {
        [MEDIA]: publicUrl
          ? { prefix: "media", disablePayloadAccessControl: true, generateFileURL: ({ filename, prefix }) => `${publicUrl}/${prefix ? `${prefix}/` : ""}${filename}` }
          : { prefix: "media" },
      },
      config: {
        endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        region: "auto",
        credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "", secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "" },
      },
    }),
    mcp(),
  ],
  graphQL: { disable: true },
  telemetry: false,
});
