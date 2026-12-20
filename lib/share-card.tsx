import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import Mark from "@/components/Mark";
import { imageDataUrl } from "./image-data";

type Card = { title: string; line?: string; image?: string | null; dark?: boolean };

export async function shareCard({ title, line, image, dark }: Card) {
  const [cover, geist] = await Promise.all([
    imageDataUrl(image),
    readFile(join(process.cwd(), "assets/fonts/Geist-Regular.ttf")),
  ]);
  const label = title.length > 90 ? title.slice(0, 87) + "…" : title;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: dark ? "#181b29" : "#fbf8f1", color: dark ? "#fbf8f1" : "#191b24", fontFamily: "Geist", padding: 64 }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, paddingRight: cover ? 48 : 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 28 }}>
          <Mark />wearenifa.com
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: label.length > 55 ? 48 : label.length > 26 ? 62 : 88, lineHeight: 1.04, letterSpacing: "-0.045em" }}>{label}</div>
          <div style={{ fontSize: 29, color: dark ? "#a8bfff" : "#ba341d", lineHeight: 1.3 }}>{line}</div>
        </div>
      </div>
      {/* ImageResponse renders a PNG on the server and needs a plain image element. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {cover && <img src={cover} alt="" width={420} height={502} style={{ width: 420, height: 502, objectFit: "cover" }} />}
    </div>,
    { width: 1200, height: 630, fonts: [{ name: "Geist", data: geist, style: "normal", weight: 400 }] },
  );
}
