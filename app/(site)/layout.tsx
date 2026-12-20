import type { Metadata } from "next";
import { Anek_Malayalam, Geist, Instrument_Serif } from "next/font/google";
import { draftMode } from "next/headers";
import Link from "next/link";
import { ViewTransition } from "react";
import LivePreview from "@/components/LivePreview";
import Reveal from "@/components/Reveal";
import SiteHeader from "@/components/SiteHeader";
import { getFamily, getMembers } from "@/lib/content";
import { brandUrl } from "@/lib/brand.mjs";
import "./globals.css";

const display = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--font-display", display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

// Only for Malayalam text; Latin always comes from Geist.
// Not preloaded: the browser fetches it only when a page actually shows Malayalam (its unicode-range), saving 65KB elsewhere.
const anek = Anek_Malayalam({ subsets: ["malayalam"], variable: "--font-anek", display: "swap", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const [family, members] = await Promise.all([getFamily(), getMembers()]);
  const name = family?.name ?? "Nifa";
  return {
    metadataBase: new URL(process.env.SITE_URL ?? "https://www.wearenifa.com"),
    title: { default: `${name} — Nisham and Fazna`, template: `%s · ${name}` },
    description: family?.intro,
    applicationName: name,
    icons: {
      icon: [
        { url: brandUrl("favicon.ico"), type: "image/x-icon", sizes: "16x16 32x32 48x48 64x64" },
        { url: brandUrl("icon.svg"), type: "image/svg+xml", sizes: "any" },
      ],
      apple: { url: brandUrl("apple-icon.png"), type: "image/png", sizes: "180x180" },
    },
    authors: members.map((m) => ({ name: m.name, url: `/${m.slug}` })),
    robots: { index: true, follow: true },
    openGraph: { siteName: name, type: "website", locale: "en_IN", url: "/" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [family, members, preview] = await Promise.all([getFamily(), getMembers(), draftMode().then((d) => d.isEnabled)]);
  const name = family?.name ?? "Nifa";
  const people = members.map((m) => ({ href: `/${m.slug}`, label: m.shortName || m.name }));
  const items = [{ href: "/posts", label: "Writing" }, { href: "/work", label: "Work" }, { href: "/gallery", label: "Gallery" }, ...people];

  return (
    <html lang="en" className={`${display.variable} ${geist.variable} ${anek.variable}`} suppressHydrationWarning>
      <head>
        {/* Lets scroll reveals hide content only while script is running. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <SiteHeader name={name} items={items} />
        <ViewTransition>
          <main id="main">{children}</main>
        </ViewTransition>
        <footer className="site-footer">
          <div className="container">
            <div className="top">
              <div>
                <Link href="/" className="wordmark">
                  <i aria-hidden="true" />
                  {name}
                </Link>
                <p className="meta" style={{ marginTop: "0.9rem", maxWidth: "32ch" }}>
                  {family?.intro}
                </p>
              </div>
              <div>
                <h4>Site</h4>
                <ul>
                  {items.map((i) => (
                    <li key={i.href}>
                      <Link href={i.href}>{i.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4>Family</h4>
                <ul>
                  <li>
                    <Link href="/admin">Sign in to post</Link>
                  </li>
                  <li>
                    <a href="mailto:hello@wearenifa.com">hello@wearenifa.com</a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="bottom">
              <span>© {new Date().getFullYear()} {name}</span>
              <span>wearenifa.com</span>
            </div>
            <div className="big" aria-hidden="true">
              {name}
            </div>
          </div>
        </footer>
        <Reveal />
        {preview && <LivePreview />}
      </body>
    </html>
  );
}
