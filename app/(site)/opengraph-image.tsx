import { shareCard } from "@/lib/share-card";
import { getFamily } from "@/lib/content";

export const alt = "Nifa — Nisham and Fazna";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const family = await getFamily();
  return shareCard({ title: family?.name ?? "Nifa", line: "Nisham and Fazna · Life, work & writing", image: family?.heroPhoto });
}
