import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DRIX STUDIO — Professional Video, Podcast & Audio Production",
  description:
    "Broadcast-grade non-linear video editing, multi-cam podcast production, audio mastering, shorts factory and publishing workspace."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0a0b0d] text-[#eceef2] antialiased selection:bg-[#e0a130]/30 selection:text-[#f8f9fb]">
        {children}
      </body>
    </html>
  );
}
