import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import { brandUrl } from "./lib/brand.mjs";

/** Photos in Cloudflare R2 are served from the bucket's public address (payload.config.ts). */
const r2 = process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL) : null;

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  images: {
    // AVIF where the browser takes it (smaller than WebP), and resized copies kept for 31 days.
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2678400,
    // Pictures the site may resize: files in public/media, uploads served by the CMS (/api/media/file,
    // which can carry ?prefix=), and the R2 bucket.
    localPatterns: [{ pathname: "/media/**", search: "" }, { pathname: "/api/media/file/**" }],
    remotePatterns: r2 ? [{ protocol: r2.protocol.replace(":", "") as "https", hostname: r2.hostname, pathname: "/**" }] : [],
  },
  // Links from the old wedding invitation keep working.
  async redirects() {
    return [
      { source: "/favicon.ico", destination: brandUrl("favicon.ico"), permanent: false },
      { source: "/apple-touch-icon.png", destination: brandUrl("apple-icon.png"), permanent: false },
      { source: "/bride/:path*", destination: "/fazna", permanent: true },
      { source: "/groom/:path*", destination: "/nisham", permanent: true },
      { source: "/keystatic/:path*", destination: "/admin", permanent: false },
    ];
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
