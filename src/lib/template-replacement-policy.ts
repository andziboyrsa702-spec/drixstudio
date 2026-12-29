/**
 * Single source of truth for legacy graphic template categories replaced by the user's
 * verbatim HTML/CSS/SVG template collections:
 *   - Corporate: 16 Vector Artboards + Broadcast o10
 *   - Events: 9 Vector Artboards + Sports & Events S01–S15
 *   - Church: Church C01–C10 + Broadcast o22–o25
 *   - Sports / Football: Sports & Events S01–S15 + Broadcast o3–o9
 *   - News: Broadcast o1, o2, o15–o18
 *   - Weather: Broadcast o11–o14
 *   - Podcast: Broadcast o19–o21
 */

export const REPLACED_LEGACY_GRAPHIC_CATEGORIES = new Set<string>([
  "Corporate",
  "Events",
  "Church",
  "Sports",
  "News",
  "Weather",
  "Podcast"
]);

export const DRIX_ALL_TEMPLATE_GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Anton&family=Archivo:wght@400;700;800&family=Archivo+Black&family=Bangers&family=Bebas+Neue&family=Bitter:wght@100..900&family=Bodoni+Moda:ital,wght@0,400;0,700;1,400&family=Cardo:ital@0;1&family=Caveat&family=Cinzel&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,500&family=DM+Sans:wght@100..1000&family=DM+Serif+Display:ital@0;1&family=Fira+Sans:wght@100;300;900&family=Fraunces:ital,wght@0,300;0,400;1,400&family=Great+Vibes&family=Inter:wght@300..900&family=Italiana&family=Lora:ital,wght@0,400..700;1,400&family=Marcellus&family=Monoton&family=Monsieur+La+Doulaise&family=Montserrat:wght@100..900&family=Orbitron&family=Outfit:wght@300..800&family=Pinyon+Script&family=Playfair+Display:ital,wght@0,600;1,600&family=Poppins:wght@300;600;700&family=Righteous&family=Roboto+Condensed:wght@700&family=Shippori+Mincho&family=Shrikhand&family=Space+Mono&family=Syne:wght@400..800&family=Tenor+Sans&family=Unbounded:wght@400;700;900&display=swap";

export function isLegacyTemplateReplaced(item: {
  category: string;
  name?: string;
  isVideo?: boolean;
}): boolean {
  if (item.isVideo || item.category === "Video") return false;
  if (REPLACED_LEGACY_GRAPHIC_CATEGORIES.has(item.category)) return true;
  if (item.name && /\b(weather|forecast)\b/i.test(item.name)) return true;
  return false;
}
