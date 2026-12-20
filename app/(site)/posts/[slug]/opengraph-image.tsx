import { shareCard } from "@/lib/share-card";
import { byline, formatDate, getMembers, getPost, kindLabel } from "@/lib/content";

export const alt = "Writing on wearenifa.com";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export { generateStaticParams } from "./page";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getPost((await params).slug);
  const line = post ? `${kindLabel(post.kind)} by ${byline(post.authors, await getMembers())} · ${formatDate(post.date, { day: undefined })}` : "";
  return shareCard({ title: post?.title ?? "Writing", line, image: post?.cover || post?.gallery[0]?.image });
}
