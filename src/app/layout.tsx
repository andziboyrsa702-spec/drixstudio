import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DRIX STUDIO", template: "%s · DRIX STUDIO" },
  applicationName: "DRIX STUDIO",
  category: "video",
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
      </head>
      <body className="min-h-screen bg-[#000000] text-[#f4f4f4] antialiased selection:bg-[#ed1c2b]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
