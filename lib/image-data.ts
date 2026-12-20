import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * A picture as a data URL, for the share cards (opengraph-image), which can't load images by address.
 * Handles the three kinds of picture address the site has: a file in public/ (/media/...), an upload
 * kept on this computer (/api/media/file/<name>, read from media/), and an R2 address (https://...).
 */
export async function imageDataUrl(src: string | null | undefined): Promise<string | null> {
  if (!src) return null;
  try {
    let bytes: Buffer;
    const local = src.match(/^\/api\/media\/file\/([^?]+)/);
    if (/^https?:\/\//.test(src)) {
      const res = await fetch(src);
      if (!res.ok) return null;
      bytes = Buffer.from(await res.arrayBuffer());
    } else if (local) {
      bytes = await readFile(join(process.cwd(), "media", decodeURIComponent(local[1])));
    } else {
      bytes = await readFile(join(process.cwd(), "public", src));
    }
    const ext = src.split("?")[0].split(".").pop()?.toLowerCase();
    const type = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}
