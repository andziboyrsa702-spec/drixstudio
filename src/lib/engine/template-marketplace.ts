/**
 * DRIX Unified Template Marketplace / Library Registry.
 *
 * Unites all 3 existing creative catalogs (zero duplication!):
 *   • LIVE_GRAPHIC_CATALOG (316 posters, news, football, church, events, social)
 *   • PRESENTATION_DECKS_50 (50 multi-slide .PPTX presentation decks)
 *   • VIDEO_CATALOG_30 (30 unique 10–20s video intros & outros with unique MP3 audio)
 *
 * Provides curated collections, category breakdowns, full-text search, editable
 * `DrixTemplateDocument` conversion, and responsive aspect-ratio variations (16:9, 9:16, 4:5, 1:1).
 */

import { LIVE_GRAPHIC_CATALOG, type LiveGraphicTemplate } from "../live-graphic-template";
import { PRESENTATION_DECKS_50 } from "../presentations-catalog-50";
import { VIDEO_CATALOG_30 } from "../video-catalog-30";
import {
  convertLiveTemplateToDocument,
  resizeDocumentWithConstraints,
  type DrixTemplateDocument
} from "./template-document";

export type MarketplaceItemKind = "graphic" | "presentation" | "video";

export type MarketplaceItem = {
  id: string;
  kind: MarketplaceItemKind;
  name: string;
  category: string;
  aspectRatio: string;
  previewImageSrc?: string;
  tags: string[];
  metaLabel: string;
  href: string;
};

export type MarketplaceCollection = {
  id: string;
  title: string;
  description: string;
  itemIds: string[];
};

let cachedCatalog: MarketplaceItem[] | null = null;

/** Returns the complete unified catalog (graphics + presentations + video intros/outros). */
export function getMarketplaceCatalog(): MarketplaceItem[] {
  if (cachedCatalog) return cachedCatalog;
  const items: MarketplaceItem[] = [];

  for (const tpl of LIVE_GRAPHIC_CATALOG) {
    items.push({
      id: `gfx:${tpl.id}`,
      kind: "graphic",
      name: tpl.name,
      category: tpl.category,
      aspectRatio: tpl.aspectRatio ?? "16:9",
      previewImageSrc: tpl.backgroundImageDataUrl || tpl.featureImageDataUrl,
      tags: [tpl.category.toLowerCase(), tpl.variant, tpl.archetype ?? "poster"].filter(Boolean),
      metaLabel: `${tpl.aspectRatio ?? "16:9"} · Graphic`,
      href: `/templates/graphics?template=${encodeURIComponent(tpl.id)}`
    });
  }

  for (const deck of PRESENTATION_DECKS_50) {
    items.push({
      id: `deck:${deck.id}`,
      kind: "presentation",
      name: deck.name,
      category: deck.category,
      aspectRatio: "16:9",
      previewImageSrc: deck.coverPhotoSrc,
      tags: [deck.category.toLowerCase(), "slides", "pptx", deck.themeId],
      metaLabel: `${deck.slides.length} Slides · .PPTX`,
      href: `/templates/graphics?mode=slides&deck=${encodeURIComponent(deck.id)}`
    });
  }

  for (const vid of VIDEO_CATALOG_30) {
    items.push({
      id: `vid:${vid.id}`,
      kind: "video",
      name: vid.name,
      category: vid.topic,
      aspectRatio: "16:9",
      previewImageSrc: vid.photoSrc,
      tags: [vid.topic.toLowerCase(), vid.kind, "video", "audio", vid.choreography],
      metaLabel: `${vid.durationSec}s · ${vid.kind === "intro" ? "Intro" : "Outro"}`,
      href: `/templates/graphics?mode=videos&video=${encodeURIComponent(vid.id)}`
    });
  }

  cachedCatalog = items;
  return items;
}

export function searchMarketplace(query: string, opts?: { kind?: MarketplaceItemKind | "all"; category?: string }): MarketplaceItem[] {
  const q = query.trim().toLowerCase();
  const kind = opts?.kind ?? "all";
  const category = opts?.category?.trim().toLowerCase();

  return getMarketplaceCatalog().filter(item => {
    if (kind !== "all" && item.kind !== kind) return false;
    if (category && category !== "all" && item.category.toLowerCase() !== category) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.tags.some(t => t.includes(q))
    );
  });
}

export function getMarketplaceCategoryCounts(): Array<{ category: string; count: number }> {
  const counts = new Map<string, number>();
  for (const item of getMarketplaceCatalog()) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
}

export function getMarketplaceCollections(): MarketplaceCollection[] {
  const all = getMarketplaceCatalog();
  return [
    {
      id: "col-broadcast-news",
      title: "Broadcast & Newsroom",
      description: "Live lower-thirds, breaking headlines, evening desks, and briefing decks.",
      itemIds: all.filter(i => /news|broadcast|briefing/i.test(`${i.category} ${i.name}`)).slice(0, 12).map(i => i.id)
    },
    {
      id: "col-football-matchday",
      title: "Football & Live Sports",
      description: "Matchday posters, scorelines, pitch intros, and full-time recap sequences.",
      itemIds: all.filter(i => /football|sport|match/i.test(`${i.category} ${i.name}`)).slice(0, 12).map(i => i.id)
    },
    {
      id: "col-church-worship",
      title: "Church & Ministry",
      description: "Sanctuary service posters, worship slides, and Sunday stream openers.",
      itemIds: all.filter(i => /church|worship|gospel|sermon/i.test(`${i.category} ${i.name}`)).slice(0, 12).map(i => i.id)
    },
    {
      id: "col-executive-decks",
      title: "Executive Presentations",
      description: "21-slide flagship decks & 11-slide briefings ready for PowerPoint (.pptx).",
      itemIds: all.filter(i => i.kind === "presentation").slice(0, 12).map(i => i.id)
    },
    {
      id: "col-video-openers",
      title: "10–20s Video Intros & Outros",
      description: "30 non-repeating animated video sequences paired with thematic studio audio.",
      itemIds: all.filter(i => i.kind === "video").slice(0, 12).map(i => i.id)
    }
  ];
}

export type AspectVariantPreset = {
  id: "16:9" | "9:16" | "4:5" | "1:1";
  label: string;
  width: number;
  height: number;
  useCase: string;
  document: DrixTemplateDocument;
};

/**
 * Generates constrained editable variations across all 4 production aspect ratios
 * (Landscape 16:9, Vertical 9:16, Portrait 4:5, Square 1:1).
 */
export function generateAspectVariants(source: DrixTemplateDocument | LiveGraphicTemplate): AspectVariantPreset[] {
  const baseDoc = "schemaVersion" in source && source.schemaVersion === 2
    ? source
    : convertLiveTemplateToDocument(source as LiveGraphicTemplate);

  const specs: Array<{ id: AspectVariantPreset["id"]; label: string; width: number; height: number; useCase: string }> = [
    { id: "16:9", label: "Landscape 16:9", width: 1920, height: 1080, useCase: "YouTube · Broadcast · Slides" },
    { id: "9:16", label: "Vertical 9:16", width: 1080, height: 1920, useCase: "Reels · Shorts · TikTok" },
    { id: "4:5", label: "Portrait 4:5", width: 1080, height: 1350, useCase: "Instagram · LinkedIn Feed" },
    { id: "1:1", label: "Square 1:1", width: 1080, height: 1080, useCase: "Posts · Album · Carousel" }
  ];

  return specs.map(spec => ({
    ...spec,
    document: resizeDocumentWithConstraints(baseDoc, spec.width, spec.height, spec.id)
  }));
}
