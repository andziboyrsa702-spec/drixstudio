import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DRIX STUDIO",
  description:
    "Video editing, podcast production, audio mastering, short-form reframing and publishing studio."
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
