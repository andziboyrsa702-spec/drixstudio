import type { Metadata, Viewport } from "next";
import { getSiteUrl } from "@/lib/site-config";
import "./globals.css";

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
  themeColor: "#000000",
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
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Bitter:wght@100..900&family=DM+Sans:wght@100..1000&family=Fira+Sans:wght@100;300;900&family=Lora:ital,wght@0,400..700;1,400&family=Montserrat:wght@100..900&family=Poppins:wght@300;600&display=swap"
        />
      </head>
      <body className="relative min-h-screen overflow-x-hidden bg-[#060608] text-[#f5f5f7] antialiased selection:bg-[#ff3746]/30 selection:text-white">
        <div className="drix-ambient-bg" aria-hidden="true" />
        <div className="drix-ambient-orb-top" aria-hidden="true" />
        <div className="drix-grain-overlay" aria-hidden="true" />
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
