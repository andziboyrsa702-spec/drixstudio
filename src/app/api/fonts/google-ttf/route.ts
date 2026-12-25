import { NextRequest, NextResponse } from "next/server";

/**
 * Same-origin proxy that fetches true uncompressed TrueType (.ttf) files from Google Fonts
 * for strict allow-listed studio typefaces so exported .pptx files embed the EXACT fonts
 * used inside DRIX Studio (no Calibri / Arial substitution on the user's device).
 */
const ALLOWED_GOOGLE_FONT_FAMILIES = new Set<string>([
  "Anton",
  "Archivo",
  "Archivo Black",
  "Bebas Neue",
  "Bitter",
  "Bodoni Moda",
  "Cardo",
  "Caveat",
  "Cormorant Garamond",
  "DM Sans",
  "DM Serif Display",
  "Fira Sans",
  "Inter",
  "Italiana",
  "Lora",
  "Monoton",
  "Montserrat",
  "Orbitron",
  "Outfit",
  "Playfair Display",
  "Poppins",
  "Righteous",
  "Roboto Condensed",
  "Shippori Mincho",
  "Space Mono",
  "Syne"
]);

export async function GET(request: NextRequest) {
  const rawFamily = (request.nextUrl.searchParams.get("family") || "").trim();
  const weightRaw = Number(request.nextUrl.searchParams.get("weight") || "400");
  const weight = Number.isFinite(weightRaw) ? Math.max(100, Math.min(900, Math.round(weightRaw / 100) * 100)) : 400;
  const italic = request.nextUrl.searchParams.get("italic") === "1" ? 1 : 0;

  if (!ALLOWED_GOOGLE_FONT_FAMILIES.has(rawFamily)) {
    return NextResponse.json({ error: "Unsupported font family" }, { status: 400 });
  }

  const familyQuery = encodeURIComponent(rawFamily).replace(/%20/g, "+");
  const candidateUrls = [
    `https://fonts.googleapis.com/css2?family=${familyQuery}:ital,wght@${italic},${weight}&display=swap`,
    `https://fonts.googleapis.com/css2?family=${familyQuery}:wght@${weight}&display=swap`,
    `https://fonts.googleapis.com/css2?family=${familyQuery}&display=swap`
  ];

  // Plain "Mozilla/5.0" (without modern browser tokens) makes Google Fonts return raw .ttf URLs (not .woff2 or legacy EOT).
  const cssHeaders = {
    "User-Agent": "Mozilla/5.0"
  };

  let ttfUrl: string | null = null;
  for (const url of candidateUrls) {
    try {
      const cssRes = await fetch(url, { headers: cssHeaders, next: { revalidate: 86400 } });
      if (!cssRes.ok) continue;
      const cssText = await cssRes.text();
      const match = cssText.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/i);
      if (match?.[1]) {
        ttfUrl = match[1];
        break;
      }
    } catch {
      continue;
    }
  }

  if (!ttfUrl || !ttfUrl.startsWith("https://fonts.gstatic.com/")) {
    return NextResponse.json({ error: "TrueType font unavailable" }, { status: 404 });
  }

  try {
    const fontRes = await fetch(ttfUrl, { next: { revalidate: 86400 } });
    if (!fontRes.ok) {
      return NextResponse.json({ error: "Failed to download font binary" }, { status: 502 });
    }
    const bytes = await fontRes.arrayBuffer();
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": "font/ttf",
        "Cache-Control": "public, max-age=31536000, immutable"
      }
    });
  } catch {
    return NextResponse.json({ error: "Font fetch error" }, { status: 502 });
  }
}
