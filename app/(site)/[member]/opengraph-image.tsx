import { shareCard } from "@/lib/share-card";
import { getMember } from "@/lib/content";

export const alt = "Profile card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export { generateStaticParams } from "./page";

export default async function Image({ params }: { params: Promise<{ member: string }> }) {
  const m = await getMember((await params).member);
  return shareCard({ title: m?.name ?? "Nifa", line: [m?.role, m?.location].filter(Boolean).join(" · "), image: m?.portrait, dark: m?.tone === "dark" });
}
