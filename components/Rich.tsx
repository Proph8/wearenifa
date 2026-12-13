import { RichText } from "@payloadcms/richtext-lexical/react";
import type { Rich as Data } from "@/lib/content";

/** A long text from the CMS editor (posts, About letters, project details). Line breaks render as <br>. */
export default function Rich({ data }: { data: Data }) {
  if (!data) return null;
  return <RichText data={data} disableContainer />;
}
