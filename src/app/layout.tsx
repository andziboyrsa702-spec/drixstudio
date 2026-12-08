import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DRIX STUDIO — Production workspace",
  description: "A professional workspace for video, podcast and audio production."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}