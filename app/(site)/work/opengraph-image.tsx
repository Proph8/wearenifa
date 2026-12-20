import { shareCard } from "@/lib/share-card";
import { getProjects } from "@/lib/content";

export const alt = "Work";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return shareCard({ title: "Our work", line: "Products and tools by Nisham and Fazna", image: (await getProjects())[0]?.image, dark: true });
}
