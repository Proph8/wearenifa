import { shareCard } from "@/lib/share-card";
import { getAlbum } from "@/lib/content";

export const alt = "Photo album";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export { generateStaticParams } from "./page";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const album = await getAlbum((await params).slug);
  return shareCard({ title: album?.title ?? "Gallery", line: "Nisham and Fazna · Photo album", image: album?.photos[0]?.image });
}
