import { shareCard } from "@/lib/share-card";
import { getProject, getMember } from "@/lib/content";

export const alt = "Project";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export { generateStaticParams } from "./page";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProject((await params).slug);
  const author = p && await getMember(p.member);
  return shareCard({ title: p?.title ?? "Work", line: [author?.name, p?.year].filter(Boolean).join(" · "), image: p?.image, dark: author?.tone === "dark" });
}
