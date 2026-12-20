import type { Metadata, Viewport } from "next";
import { MobileRemoteClient } from "./remote-client";

export const metadata: Metadata = {
  title: "DRIX Live Remote · Mobile Scene Switcher",
  description: "Switch live cameras, scenes, transitions, and Fade-to-Black from your phone."
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#050505"
};

export default function LiveRemotePage() {
  return <MobileRemoteClient />;
}
