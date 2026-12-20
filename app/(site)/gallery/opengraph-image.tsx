import { shareCard } from "@/lib/share-card";
import { getAlbums } from "@/lib/content";

export const alt = "Gallery";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return shareCard({ title: "Photo albums", line: "Nisham and Fazna · Gallery", image: (await getAlbums())[0]?.photos[0]?.image });
}
