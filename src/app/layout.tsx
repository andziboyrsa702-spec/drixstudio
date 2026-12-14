import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DRIX STUDIO", template: "%s · DRIX STUDIO" },
  applicationName: "DRIX STUDIO",
  category: "video",
  themeColor: "#090a0d",
  description:
    "DRIX STUDIO is a creative production workspace for video editing, audio engineering, podcast production, live production, branding and delivery."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#13161b] text-[#f2f2f2] antialiased selection:bg-white/20 selection:text-white">
        {children}
      </body>
    </html>
  );
}
