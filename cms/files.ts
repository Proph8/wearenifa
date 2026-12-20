import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";

/**
 * The content files in content/ (written by the old Keystatic editor). They are two things now:
 * - what `npm run seed` copies into an empty CMS, and
 * - what the site shows while the CMS can't be reached or hasn't been filled yet, so it never breaks.
 * Picture fields hold paths under public/ (e.g. /media/family/hillside.jpg).
 */

export type FileEntry = { slug: string; data: Record<string, unknown>; markdown: string };

const root = path.join(process.cwd(), "content");

/** A .mdoc file: YAML between the --- lines, then the Markdown body. */
function splitFrontmatter(raw: string): { data: Record<string, unknown>; markdown: string } {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, markdown: raw };
  return { data: (parse(m[1]) as Record<string, unknown>) ?? {}, markdown: m[2].trim() };
}

async function readCollection(folder: string): Promise<FileEntry[]> {
  const dir = path.join(root, folder);
  let names: string[] = [];
  try {
    names = (await readdir(dir)).filter((n) => n.endsWith(".mdoc")).sort();
  } catch {
    return [];
  }
  return Promise.all(
    names.map(async (name) => ({ slug: name.replace(/\.mdoc$/, ""), ...splitFrontmatter(await readFile(path.join(dir, name), "utf8")) })),
  );
}

export async function readFiles() {
  const [members, posts, projects, familyRaw] = await Promise.all([
    readCollection("members"),
    readCollection("posts"),
    readCollection("projects"),
    readFile(path.join(root, "family.yaml"), "utf8").catch(() => ""),
  ]);
  return { members, posts, projects, family: (parse(familyRaw) as Record<string, unknown>) ?? {} };
}
