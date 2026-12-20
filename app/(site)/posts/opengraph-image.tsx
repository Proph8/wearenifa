import { shareCard } from "@/lib/share-card";
import { getFamily } from "@/lib/content";

export const alt = "Writing";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return shareCard({ title: "Writing", line: "Essays, poems and notes by Nisham and Fazna", image: (await getFamily())?.heroPhoto });
}
