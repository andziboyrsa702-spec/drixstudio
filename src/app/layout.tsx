import type { Metadata, Viewport } from "next";
import { TemplateFontsLoader } from "@/components/template-fonts-loader";
import { getSiteUrl } from "@/lib/site-config";
import "./globals.css";
import "./glass.css";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "DRIX STUDIO", template: "%s · DRIX STUDIO" },
  applicationName: "DRIX STUDIO",
  category: "video",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "DRIX STUDIO",
    url: siteUrl,
    title: "DRIX STUDIO",
    description:
      "DRIX STUDIO is a creative production workspace for video editing, audio engineering, podcast production, live production, branding and delivery."
  },
  icons: {
    icon: [{ url: "/icon.png", type: "image/png", sizes: "512x512" }, { url: "/favicon.ico", type: "image/x-icon" }],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-icon.png", sizes: "512x512", type: "image/png" }]
  },
  description:
    "DRIX STUDIO is a creative production workspace for video editing, audio engineering, podcast production, live production, branding and delivery."
};

export const viewport: Viewport = {
  themeColor: "#0a0608",
  colorScheme: "dark"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          rel="preload"
          href="/fonts/drix-inter-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href="/fonts/display-fonts.css" />
      </head>
      <body className="relative min-h-screen overflow-x-hidden bg-[#0a0608] font-sans text-[#f5f5f7] antialiased selection:bg-[#ff5468]/30 selection:text-white">
        <TemplateFontsLoader />
        <div className="drix-ambient-bg" aria-hidden="true" />
        <div className="drix-ambient-orb-top" aria-hidden="true" />
        <div className="drix-grain-overlay" aria-hidden="true" />
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
