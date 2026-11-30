import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { SiteHeader } from "@/components/site-header";
import { SITE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${SITE.name}: book seats for films in Bangkok`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  icons: { icon: { url: "/favicon.svg", type: "image/svg+xml" } },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: { type: "website", title: `${SITE.name}: book seats for films in Bangkok`, description: SITE.description },
  twitter: { card: "summary_large_image" },
  other: { "site-kind": "other", "page-type": "place", "page-kind": "place" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#e5e1d8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The design kit reads these attributes: docs/ui-design.md, section 1 (kind place, dealt buttons "block").
    // suppressHydrationWarning: the kit's two head scripts below add classes to <html> before React hydrates.
    <html lang="en" data-type="place" data-radius="soft" data-buttons="block" data-motion suppressHydrationWarning>
      <head>
        {/* The hero's entrance and the dealt moment's guard, set before the first paint (the kit's starter.html). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);" +
              "document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)",
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- the dealt pairing, loaded exactly as start.mjs prints it */}
        <link
          href="https://fonts.googleapis.com/css2?family=Zilla+Slab:wght@400;500;600&family=Rethink+Sans:wght@400..600&display=swap"
          rel="stylesheet"
        />
        {/* The design kit, served as plain files from /public/assets (the skill's rule for framework builds). */}
        {/* eslint-disable @next/next/no-css-tags */}
        <link rel="stylesheet" href="/assets/system.css" />
        <link rel="stylesheet" href="/assets/ui/cards.css" />
        <link rel="stylesheet" href="/assets/motion/motion.css" />
        <link rel="stylesheet" href="/assets/layout/layout.css" />
        {/* eslint-enable @next/next/no-css-tags */}
      </head>
      <body>
        <SiteHeader />
        {/* Each page brings its own main and footer: (site)/layout.tsx for inner pages, page.tsx for the home page. */}
        {children}
        {/* The kit's behaviour (nav sheet, phone bar, hours) and its hover/press layer, run once after hydration. */}
        <Script src="/assets/system.js" type="module" strategy="afterInteractive" />
        <Script src="/assets/motion/motion.js" type="module" strategy="afterInteractive" />
      </body>
    </html>
  );
}
