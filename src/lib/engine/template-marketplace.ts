/**
 * DRIX Unified Template Marketplace / Library Registry.
 *
 * Single source of truth uniting ALL 6 creative formats (zero duplicated catalogs!):
 *   1. Posters & Print (editorial, events, church, school, football, corporate)
 *   2. Social Graphics (1:1, 4:5, 9:16 social feed & story designs)
 *   3. Presentations (50 multi-slide .PPTX decks)
 *   4. Intros (10 original animated 16:9 silent video designs)
 *   5. Motion Templates (animated graphics, broadcast lower-thirds, overlays & loops)
 */

import { isVideoTemplate, LIVE_GRAPHIC_CATALOG, type LiveGraphicTemplate } from "../live-graphic-template";
import { PRESENTATION_DECKS_22 } from "../presentation-decks-220";
import { VECTOR_ARTBOARD_CATALOG } from "../vector-artboard-catalog";
import { BROADCAST_OVERLAYS_25 } from "../broadcast-overlays-25";
import { CHURCH_DESIGNS_10 } from "../church-designs-10";
import { SPORTS_EVENTS_DESIGNS_15 } from "../sports-events-designs-15";
import { EVENT_POSTERS_20 } from "../event-posters-20";
import { isLegacyTemplateReplaced } from "../template-replacement-policy";
import {
  convertLiveTemplateToDocument,
  resizeDocumentWithConstraints,
  type DrixTemplateDocument
} from "./template-document";

export type MarketplaceItemKind = "graphic" | "presentation" | "video" | "motion";

export type UnifiedFormatGroup = "posters" | "social" | "presentations" | "intros" | "motion";

export type MarketplaceItem = {
  id: string;
  rawId: string;
  kind: MarketplaceItemKind;
  formatGroup: UnifiedFormatGroup;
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

function classifyGraphicGroup(tpl: LiveGraphicTemplate): { kind: "graphic" | "motion"; formatGroup: UnifiedFormatGroup } {
  if (isVideoTemplate(tpl) || tpl.category === "Video" || tpl.category === "News" || tpl.category === "Podcast") {
    return { kind: "motion", formatGroup: "motion" };
  }
  if (tpl.category === "Social" || tpl.aspectRatio === "1:1" || tpl.aspectRatio === "9:16") {
    return { kind: "graphic", formatGroup: "social" };
  }
  return { kind: "graphic", formatGroup: "posters" };
}

/** Returns the complete unified library across all 6 format groups. */
export function getMarketplaceCatalog(): MarketplaceItem[] {
  if (cachedCatalog) return cachedCatalog;
  const items: MarketplaceItem[] = [];

  for (const tpl of LIVE_GRAPHIC_CATALOG) {
    if (isLegacyTemplateReplaced({ category: tpl.category, name: tpl.name, isVideo: isVideoTemplate(tpl) })) {
      continue;
    }
    const { kind, formatGroup } = classifyGraphicGroup(tpl);
    items.push({
      id: `${kind === "motion" ? "mot" : "gfx"}:${tpl.id}`,
      rawId: tpl.id,
      kind,
      formatGroup,
      name: tpl.name,
      category: tpl.category,
      aspectRatio: tpl.aspectRatio ?? "16:9",
      previewImageSrc: tpl.backgroundImageDataUrl || tpl.featureImageDataUrl,
      tags: [tpl.category.toLowerCase(), tpl.variant, tpl.archetype ?? "poster", formatGroup].filter(Boolean),
      metaLabel: `${tpl.aspectRatio ?? "16:9"} · ${kind === "motion" ? "Motion" : formatGroup === "social" ? "Social" : "Poster"}`,
      href: `/templates/graphics?template=${encodeURIComponent(tpl.id)}`
    });
  }

  for (const art of VECTOR_ARTBOARD_CATALOG) {
    items.push({
      id: `vec:${art.id}`,
      rawId: art.id,
      kind: "graphic",
      formatGroup: "posters",
      name: art.name,
      category: art.category,
      aspectRatio: art.formatLabel,
      tags: [art.category.toLowerCase(), art.style.toLowerCase(), "vector", "html", "svg"],
      metaLabel: `${art.formatLabel} · Vector`,
      href: `/templates/graphics?mode=vector&artboard=${encodeURIComponent(art.id)}`
    });
  }

  for (const ov of BROADCAST_OVERLAYS_25) {
    items.push({
      id: `bo:${ov.id}`,
      rawId: ov.id,
      kind: "motion",
      formatGroup: "motion",
      name: ov.fullLabel,
      category: ov.category,
      aspectRatio: "16:9",
      tags: [ov.category.toLowerCase(), "broadcast", "overlay", "transparent", "solo"],
      metaLabel: `16:9 · Overlay`,
      href: `/templates/graphics?mode=broadcast&item=${encodeURIComponent(ov.id)}`
    });
  }

  for (const ch of CHURCH_DESIGNS_10) {
    items.push({
      id: `ch:${ch.id}`,
      rawId: ch.id,
      kind: "graphic",
      formatGroup: "posters",
      name: ch.name,
      category: "Church",
      aspectRatio: ch.formatLabel,
      tags: ["church", "ministry", "poster", "svg", ch.code.toLowerCase()],
      metaLabel: `${ch.formatLabel} · Church`,
      href: `/templates/graphics?mode=church&item=${encodeURIComponent(ch.id)}`
    });
  }

  for (const se of SPORTS_EVENTS_DESIGNS_15) {
    items.push({
      id: `se:${se.id}`,
      rawId: se.id,
      kind: "graphic",
      formatGroup: se.formatLabel.includes("Story") || se.formatLabel.includes("Square") ? "social" : "posters",
      name: se.name,
      category: se.subCategory === "Football" ? "Football" : "Sports & Events",
      aspectRatio: se.formatLabel,
      tags: [se.subCategory.toLowerCase(), "football", "sports", "events", se.code.toLowerCase()],
      metaLabel: `${se.formatLabel} · ${se.subCategory}`,
      href: `/templates/graphics?mode=sports&item=${encodeURIComponent(se.id)}`
    });
  }

  for (const ep of EVENT_POSTERS_20) {
    items.push({
      id: `ep:${ep.id}`,
      rawId: ep.id,
      kind: "graphic",
      formatGroup: ep.formatLabel === "9:16" || ep.formatLabel === "1:1" ? "social" : "posters",
      name: ep.fullLabel,
      category: `Events · ${ep.category}`,
      aspectRatio: ep.formatLabel,
      tags: ["event", "poster", ep.category.toLowerCase(), ep.formatLabel.toLowerCase(), ep.code],
      metaLabel: `${ep.formatLabel} · ${ep.photoSlotsCount > 0 ? `${ep.photoSlotsCount} photo slot${ep.photoSlotsCount > 1 ? "s" : ""}` : "Typographic"}`,
      href: `/templates/graphics?mode=eventPosters&item=${encodeURIComponent(ep.id)}`
    });
  }

  for (const deck of PRESENTATION_DECKS_22) {
    items.push({
      id: `deck:${deck.id}`,
      rawId: deck.id,
      kind: "presentation",
      formatGroup: "presentations",
      name: deck.fullLabel,
      category: "Presentations",
      aspectRatio: "16:9",
      tags: ["presentation", "slides", "pptx", "editable", deck.name.toLowerCase()],
      metaLabel: `${deck.slides.length} Slides · .PPTX`,
      href: `/templates/graphics?mode=presentations&item=${encodeURIComponent(deck.id)}`
    });
  }

  const introDesigns = [
    ["welcome", "Welcome", "Channel opener"],
    ["church", "Church", "Worship & ministry"],
    ["news", "News", "News broadcast"],
    ["sports", "Sports", "Sports highlights"],
    ["podcast", "Podcast", "Podcast opener"],
    ["gaming", "Gaming", "Gaming channel"],
    ["music", "Music", "Music channel"],
    ["business", "Business", "Corporate opener"],
    ["travel", "Travel", "Travel stories"],
    ["education", "Education", "Learning channel"]
  ] as const;
  for (const [id, name, category] of introDesigns) {
    items.push({
      id: `drix-intro:${id}`,
      rawId: id,
      kind: "video",
      formatGroup: "intros",
      name: `${name} Intro`,
      category,
      aspectRatio: "16:9",
      tags: [category.toLowerCase(), "intro", "silent", "1920x1080", "30fps"],
      metaLabel: "4s · Silent · 1080p",
      href: "/templates/graphics?mode=videos"
    });
  }

  cachedCatalog = items;
  return items;
}

export function getUnifiedLibraryStats(): Record<UnifiedFormatGroup | "total", number> {
  const all = getMarketplaceCatalog();
  const stats: Record<UnifiedFormatGroup | "total", number> = {
    total: all.length,
    posters: 0,
    social: 0,
    presentations: 0,
    intros: 0,
    motion: 0
  };
  for (const item of all) {
    stats[item.formatGroup] += 1;
  }
  return stats;
}

export function searchMarketplace(
  query: string,
  opts?: { kind?: MarketplaceItemKind | "all"; group?: UnifiedFormatGroup | "all"; category?: string }
): MarketplaceItem[] {
  const q = query.trim().toLowerCase();
  const kind = opts?.kind ?? "all";
  const group = opts?.group ?? "all";
  const category = opts?.category?.trim().toLowerCase();

  return getMarketplaceCatalog().filter(item => {
    if (kind !== "all" && item.kind !== kind) return false;
    if (group !== "all" && item.formatGroup !== group) return false;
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
      title: "Broadcast & Motion",
      description: "Live lower-thirds, breaking headlines, evening desks, and animated overlays.",
      itemIds: all.filter(i => i.formatGroup === "motion" || /news|broadcast|briefing/i.test(`${i.category} ${i.name}`)).slice(0, 12).map(i => i.id)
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
      itemIds: all.filter(i => i.formatGroup === "presentations").slice(0, 12).map(i => i.id)
    },
    {
      id: "col-video-openers",
      title: "DrixStudio Animated Intros",
      description: "Ten original animated 16:9 openers with editable titles and silent HD export.",
      itemIds: all.filter(i => i.formatGroup === "intros").slice(0, 10).map(i => i.id)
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
