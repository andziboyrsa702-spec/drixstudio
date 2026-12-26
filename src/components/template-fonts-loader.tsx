"use client";

import { useEffect } from "react";
import { DRIX_ALL_TEMPLATE_GOOGLE_FONTS_URL } from "@/lib/template-replacement-policy";

/**
 * Loads extended template Google Fonts asynchronously after first paint so
 * slow or offline networks never block initial page rendering. Core UI and
 * display fonts load locally from /fonts/display-fonts.css.
 */
export function TemplateFontsLoader() {
  useEffect(() => {
    const id = "drix-template-google-fonts";
    if (document.getElementById(id)) return;
    // Skip downloading 26 template fonts on auth/login pages so sign-in stays instant.
    const path = window.location.pathname;
    if (path === "/login" || path.startsWith("/auth/")) return;

    const inject = () => {
      if (document.getElementById(id)) return;
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = DRIX_ALL_TEMPLATE_GOOGLE_FONTS_URL;
      document.head.appendChild(link);
    };

    if ("requestIdleCallback" in window) {
      const idleId = window.requestIdleCallback(inject, { timeout: 2500 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = setTimeout(inject, 600);
    return () => clearTimeout(timer);
  }, []);

  return null;
}
