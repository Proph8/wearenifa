import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { readFile } from "node:fs/promises";
import { directory, files } from "../lib/brand.mjs";

// Run only on production builds. Never write to a shared bucket on a preview or local build.
if (process.env.VERCEL_ENV === "production") {
  const env = process.env;
  for (const key of ["R2_ACCOUNT_ID", "R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_PUBLIC_URL"]) {
    if (!env[key]) throw new Error(`Missing ${key} for production artwork`);
  }
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
    requestChecksumCalculation: "WHEN_REQUIRED",
  });

  for (const [file, type] of Object.entries(files)) {
    const object = { Bucket: env.R2_BUCKET, Key: `${directory}/${file}` };
    const bytes = await readFile(`public/${object.Key}`);
    try {
      const existing = await client.send(new GetObjectCommand(object));
      if (!bytes.equals(await existing.Body.transformToByteArray())) {
        throw new Error(`Different artwork already exists at ${object.Key}. Bump the brand directory.`);
      }
    } catch (error) {
      if (error.name !== "NoSuchKey") throw error;
      await client.send(new PutObjectCommand({
        ...object, Body: bytes, ContentType: type, IfNoneMatch: "*",
        CacheControl: "public, max-age=31536000, immutable",
      }));
      console.log(`Published ${object.Key} to R2`);
    }
  }
}
