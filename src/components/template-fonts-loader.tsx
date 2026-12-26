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
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = DRIX_ALL_TEMPLATE_GOOGLE_FONTS_URL;
    document.head.appendChild(link);
  }, []);

  return null;
}
