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
  themeColor: "#090a0d",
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
        <link rel="stylesheet" href="/fonts/display-fonts.css" />
      </head>
      <body className="min-h-screen bg-[#090a0d] text-[#f5f6f8] antialiased selection:bg-white/20 selection:text-white">
        {children}
      </body>
    </html>
  );
}
