"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileUp,
  FolderOpen,
  Play,
  Plus,
  Presentation,
  Save,
  Search,
  Trash2,
  X
} from "lucide-react";
import {
  createBlankSlide,
  exportDeckToPptx,
  getSlideTheme,
  parseSlideDeckJson,
  SLIDE_LAYOUT_OPTIONS,
  SLIDE_THEMES,
  type SlideCoverVariant,
  type SlideDeck,
  type SlideItem,
  type SlideLayoutKind,
  type SlideTheme,
  type SlideThemeId
} from "@/lib/slides-engine";
import { PRESENTATION_DECKS_50 } from "@/lib/presentations-catalog-50";
import { STUDIO_TEMPLATE_PHOTOS } from "@/lib/live-graphic-template";

const SAVED_DECKS_KEY = "drix_saved_slide_decks_v1";

export function SlidePreview({
  deck,
  slide,
  slideIndex,
  totalSlides,
  theme,
  compact = false
}: {
  deck: SlideDeck;
  slide: SlideItem;
  slideIndex: number;
  totalSlides: number;
  theme: SlideTheme;
  compact?: boolean;
}) {
  const isSection = slide.layout === "section";
  const bg = isSection ? theme.accent : theme.background;
  const fg = isSection ? "#FFFFFF" : theme.foreground;
  const mut = isSection ? "rgba(255,255,255,0.82)" : theme.muted;
  const acc = isSection ? "#FFFFFF" : theme.accent;
  const s = compact ? 0.22 : 1;
  const photo = slide.photoSrc || deck.coverPhotoSrc;

  return (
    <div
      style={{
        background: bg,
        color: fg,
        fontFamily: theme.bodyFont,
        containerType: "inline-size"
      }}
      className="relative aspect-video w-full overflow-hidden select-none"
    >
      {/* Top chrome */}
      {slide.layout !== "title" && !isSection && (
        <div
          style={{ borderColor: theme.border }}
          className="absolute inset-x-[5.8%] top-[5%] flex items-center justify-between border-b pb-[1.2%]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span style={{ background: acc }} className="inline-block h-[0.4cqw] w-[3cqw] shrink-0" />
            <span style={{ color: mut, fontSize: compact ? "5px" : "1.1cqw" }} className="truncate font-mono font-bold uppercase tracking-[0.14em]">
              {slide.kicker}
            </span>
          </div>
          <span style={{ color: mut, fontSize: compact ? "5px" : "1.05cqw" }} className="font-mono font-semibold shrink-0">
            {String(slideIndex + 1).padStart(2, "0")} / {String(totalSlides).padStart(2, "0")}
          </span>
        </div>
      )}

      {/* Slide Content Layouts — 5 genuinely distinct photographic editorial cover architectures */}
      {slide.layout === "title" && (() => {
        const cv: SlideCoverVariant = deck.coverVariant ?? theme.defaultCover;
        if (cv === "centered-editorial") {
          return (
            <div className="absolute inset-0 flex flex-col">
              {photo && (
                <div className="relative h-[44%] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo} alt="" className="h-full w-full object-cover" />
                  <div className="absolute inset-0" style={{ background: theme.dark ? "linear-gradient(to bottom, rgba(0,0,0,0.08), rgba(0,0,0,0.45))" : "linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.18))" }} />
                </div>
              )}
              <div style={{ borderColor: theme.border }} className={`flex flex-1 flex-col items-center justify-center px-[8%] text-center ${photo ? "" : "m-[5%] border"}`}>
                <div style={{ color: acc, fontSize: compact ? "4px" : "1.1cqw" }} className="font-mono font-bold uppercase tracking-[0.26em]">
                  {slide.kicker || deck.category}
                </div>
                <h2 style={{ fontFamily: theme.headingFont, color: fg, fontSize: compact ? "9px" : "4.4cqw", lineHeight: 1.04 }} className="mt-[2%] font-bold tracking-tight">
                  {slide.title}
                </h2>
                {slide.subtitle && (
                  <p style={{ color: mut, fontSize: compact ? "4.6px" : "1.5cqw" }} className="mt-[1.8%] max-w-[78%] leading-snug">
                    {slide.subtitle}
                  </p>
                )}
                <div style={{ color: mut, fontSize: compact ? "3.5px" : "0.9cqw" }} className="mt-[3%] font-mono uppercase tracking-[0.2em]">
                  {deck.author} · {deck.category}
                </div>
              </div>
            </div>
          );
        }
        if (cv === "split-block") {
          return (
            <>
              <div style={{ background: acc }} className="absolute inset-y-0 right-0 flex w-[42%] items-center justify-center overflow-hidden">
                {photo ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo} alt="" className="h-full w-full object-cover" />
                    <div className="absolute inset-0" style={{ background: acc, opacity: 0.2 }} />
                  </>
                ) : (
                  <span style={{ fontFamily: theme.headingFont, fontSize: compact ? "16px" : "10cqw", color: "rgba(255,255,255,0.28)" }} className="font-bold tracking-tighter">
                    01
                  </span>
                )}
              </div>
              <div className="absolute inset-y-[12%] left-[6%] right-[46%] flex flex-col justify-between">
                <div>
                  <div style={{ background: acc }} className="h-[0.45cqw] w-[6cqw]" />
                  <div style={{ color: acc, fontSize: compact ? "4px" : "1.05cqw" }} className="mt-[4%] font-mono font-bold uppercase tracking-[0.22em]">
                    {slide.kicker || deck.category}
                  </div>
                </div>
                <div>
                  <h2 style={{ fontFamily: theme.headingFont, color: fg, fontSize: compact ? "9px" : "4.15cqw", lineHeight: 1.04 }} className="font-bold">
                    {slide.title}
                  </h2>
                  {slide.subtitle && (
                    <p style={{ color: mut, fontSize: compact ? "4.6px" : "1.5cqw" }} className="mt-[3.5%] leading-snug">
                      {slide.subtitle}
                    </p>
                  )}
                </div>
                <div style={{ color: mut, borderColor: theme.border, fontSize: compact ? "3.5px" : "0.95cqw" }} className="border-t pt-[3%] font-mono font-semibold">
                  {deck.author} · {deck.category}
                </div>
              </div>
            </>
          );
        }
        if (cv === "oversized-index") {
          return (
            <>
              {photo && (
                <div className="absolute right-[5.5%] top-[10%] h-[42%] w-[38%] overflow-hidden border" style={{ borderColor: theme.border }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo} alt="" className="h-full w-full object-cover" />
                </div>
              )}
              <div style={{ fontFamily: theme.headingFont, color: fg, opacity: 0.065, fontSize: compact ? "24px" : "17cqw" }} className="pointer-events-none absolute -top-[4%] left-[4.5%] font-bold leading-none">
                01
              </div>
              <div className="absolute inset-x-[6%] top-[11%] bottom-[11%] flex flex-col justify-between">
                <div className="max-w-[52%]">
                  <div style={{ background: acc }} className="h-[0.45cqw] w-[8cqw]" />
                  <div style={{ color: acc, fontSize: compact ? "4px" : "1.1cqw" }} className="mt-[3%] font-mono font-bold uppercase tracking-[0.22em]">
                    {slide.kicker || deck.category}
                  </div>
                </div>
                <div>
                  <h2 style={{ fontFamily: theme.headingFont, color: fg, fontSize: compact ? "9.5px" : "5cqw", lineHeight: 1.02 }} className="max-w-[92%] font-bold tracking-tight">
                    {slide.title}
                  </h2>
                  <div style={{ borderColor: theme.border }} className="mt-[3%] flex items-end justify-between border-t pt-[2.2%]">
                    <p style={{ color: mut, fontSize: compact ? "4.6px" : "1.55cqw" }} className="max-w-[66%] leading-snug">
                      {slide.subtitle}
                    </p>
                    <span style={{ color: fg, fontSize: compact ? "3.5px" : "0.95cqw" }} className="font-mono font-bold uppercase shrink-0">
                      {deck.author}
                    </span>
                  </div>
                </div>
              </div>
            </>
          );
        }
        if (cv === "bold-poster") {
          return (
            <>
              {photo && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: theme.dark
                        ? `linear-gradient(180deg, rgba(10,10,12,0.52) 0%, rgba(10,10,12,0.86) 100%)`
                        : `linear-gradient(180deg, rgba(245,242,235,0.62) 0%, rgba(245,242,235,0.95) 100%)`
                    }}
                  />
                </>
              )}
              <div style={{ background: acc }} className="absolute inset-x-0 top-0 h-[2.4%]" />
              <div className="absolute inset-x-[6%] top-[12%] bottom-[10%] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div style={{ color: acc, fontSize: compact ? "4px" : "1.15cqw" }} className="font-mono font-bold uppercase tracking-[0.26em]">
                    {slide.kicker || deck.category}
                  </div>
                  <div style={{ color: theme.dark ? "#e8e6e1" : fg, fontSize: compact ? "3.5px" : "0.95cqw" }} className="font-mono uppercase tracking-[0.18em]">
                    {deck.category}
                  </div>
                </div>
                <h2 style={{ fontFamily: theme.headingFont, color: theme.dark ? "#ffffff" : fg, fontSize: compact ? "10px" : "5.4cqw", lineHeight: 0.96 }} className="font-extrabold uppercase tracking-tight">
                  {slide.title}
                </h2>
                <div style={{ borderTopColor: acc }} className="flex items-center justify-between border-t-2 pt-[2.2%]">
                  <p style={{ color: theme.dark ? "rgba(255,255,255,0.84)" : mut, fontSize: compact ? "4.6px" : "1.55cqw" }} className="max-w-[70%] truncate">
                    {slide.subtitle}
                  </p>
                  <span style={{ color: acc, fontSize: compact ? "3.5px" : "1cqw" }} className="font-mono font-bold uppercase shrink-0">
                    {deck.author}
                  </span>
                </div>
              </div>
            </>
          );
        }
        return (
          <>
            <div style={{ background: acc }} className="absolute inset-y-0 left-0 w-[1.8%]" />
            {photo && (
              <div className="absolute inset-y-0 right-0 w-[34%] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-black/15" />
              </div>
            )}
            <div className={`absolute inset-y-[16%] left-[7%] flex flex-col justify-between ${photo ? "right-[38%]" : "right-[8%]"}`}>
              <div>
                <div style={{ color: acc, fontSize: `${1.15 * s}cqw` }} className="font-mono font-bold uppercase tracking-[0.2em]">
                  {slide.kicker || deck.category}
                </div>
                <h2
                  style={{ fontFamily: theme.headingFont, color: fg, fontSize: compact ? "9px" : "4.25cqw", lineHeight: 1.05 }}
                  className="mt-[3%] font-bold tracking-tight"
                >
                  {slide.title}
                </h2>
                {slide.subtitle && (
                  <p style={{ color: mut, fontSize: compact ? "4.8px" : "1.55cqw" }} className="mt-[3%] max-w-[92%] leading-snug">
                    {slide.subtitle}
                  </p>
                )}
              </div>
              <div style={{ borderColor: theme.border, color: mut, fontSize: compact ? "3.5px" : "0.95cqw" }} className="flex justify-between border-t pt-[2.5%] font-mono">
                <span>{deck.author}</span>
                <span>{deck.category}</span>
              </div>
            </div>
          </>
        );
      })()}

      {isSection && (
        <div className="absolute inset-x-[6%] top-[18%] bottom-[16%] flex flex-col justify-center">
          <div style={{ fontSize: compact ? "14px" : "9.5cqw", opacity: 0.28 }} className="font-bold leading-none">
            {String(slideIndex + 1).padStart(2, "0")}
          </div>
          <div style={{ color: mut, fontSize: compact ? "4.5px" : "1.2cqw" }} className="mt-[1.5%] font-mono font-bold uppercase tracking-[0.2em]">
            {slide.kicker}
          </div>
          <h2 style={{ fontFamily: theme.headingFont, fontSize: compact ? "9px" : "4.4cqw" }} className="mt-[1%] font-bold leading-tight">
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p style={{ color: mut, fontSize: compact ? "5px" : "1.8cqw" }} className="mt-[1.8%] max-w-[75%]">
              {slide.subtitle}
            </p>
          )}
        </div>
      )}

      {slide.layout === "agenda" && (
        <div className="absolute inset-x-[5.8%] top-[15%] bottom-[12%]">
          <h2 style={{ fontFamily: theme.headingFont, fontSize: compact ? "8px" : "3.3cqw" }} className="font-bold">
            {slide.title}
          </h2>
          <div className="mt-[4%] space-y-[2.2%]">
            {(slide.bullets ?? []).slice(0, 6).map((b, i) => (
              <div
                key={i}
                style={{ borderColor: theme.border, fontSize: compact ? "5px" : "1.85cqw" }}
                className="flex items-center gap-[3%] border-b pb-[1.8%]"
              >
                <span style={{ color: acc }} className="font-mono font-bold">0{i + 1}</span>
                <span className="truncate font-medium">{b}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {slide.layout === "metrics" && (
        <div className="absolute inset-x-[5.8%] top-[15%] bottom-[12%] flex flex-col">
          <h2 style={{ fontFamily: theme.headingFont, fontSize: compact ? "8px" : "3.3cqw" }} className="font-bold">
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p style={{ color: mut, fontSize: compact ? "4.5px" : "1.4cqw" }} className="mt-[0.8%]">{slide.subtitle}</p>
          )}
          <div className="mt-[5%] grid flex-1 grid-cols-4 gap-[2.5%]">
            {(slide.metrics ?? []).slice(0, 4).map((m, i) => (
              <div
                key={i}
                style={{ background: theme.surface, borderColor: theme.border, borderTopColor: i === 0 ? acc : theme.border }}
                className="flex flex-col justify-center border border-t-4 p-[10%]"
              >
                <div style={{ color: i === 0 ? acc : fg, fontSize: compact ? "8px" : "3.6cqw", fontFamily: theme.headingFont }} className="font-bold leading-none">
                  {m.value}
                </div>
                <div style={{ fontSize: compact ? "4px" : "1.35cqw" }} className="mt-[10%] font-semibold leading-tight">
                  {m.label}
                </div>
                {m.delta && (
                  <div style={{ color: mut, fontSize: compact ? "3.5px" : "1.05cqw" }} className="mt-[5%] font-mono">
                    {m.delta}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {slide.layout === "comparison" && (
        <div className="absolute inset-x-[5.8%] top-[15%] bottom-[12%] flex flex-col">
          <h2 style={{ fontFamily: theme.headingFont, fontSize: compact ? "8px" : "3.3cqw" }} className="font-bold">
            {slide.title}
          </h2>
          <div className="mt-[4%] grid flex-1 grid-cols-2 gap-[3.5%]">
            {([
              [slide.leftHeading || "Current", slide.leftItems ?? [], false],
              [slide.rightHeading || "Target", slide.rightItems ?? [], true]
            ] as const).map(([head, list, active], col) => (
              <div
                key={col}
                style={{ background: theme.surface, borderColor: theme.border, borderTopColor: active ? acc : theme.border }}
                className="border border-t-4 p-[6%]"
              >
                <div style={{ color: active ? acc : mut, fontSize: compact ? "4px" : "1.15cqw" }} className="font-mono font-bold uppercase tracking-[0.16em]">
                  {head}
                </div>
                <ul className="mt-[5%] space-y-[4%]">
                  {list.map((txt, i) => (
                    <li key={i} style={{ fontSize: compact ? "4.5px" : "1.55cqw" }} className="flex items-start gap-[3%]">
                      <span style={{ color: active ? acc : mut }}>•</span>
                      <span>{txt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {slide.layout === "timeline" && (
        <div className="absolute inset-x-[5.8%] top-[15%] bottom-[12%] flex flex-col">
          <h2 style={{ fontFamily: theme.headingFont, fontSize: compact ? "8px" : "3.3cqw" }} className="font-bold">
            {slide.title}
          </h2>
          <div className="relative mt-[10%] flex flex-1 flex-col justify-start">
            <div style={{ background: theme.border }} className="absolute left-0 right-0 top-[22%] h-[2px]" />
            <div className="grid grid-cols-4 gap-[3%]">
              {(slide.bullets ?? []).slice(0, 4).map((st, i) => (
                <div key={i} className="relative pt-[6%]">
                  <div style={{ color: acc, fontSize: compact ? "4px" : "1.05cqw" }} className="mb-[12%] font-mono font-bold">
                    PHASE 0{i + 1}
                  </div>
                  <div style={{ background: i === 0 ? acc : fg }} className="h-[1.8cqw] w-[1.8cqw] rounded-full" />
                  <div style={{ fontSize: compact ? "4.5px" : "1.55cqw" }} className="mt-[14%] font-semibold leading-snug">
                    {st}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {slide.layout === "table" && (
        <div className="absolute inset-x-[5.8%] top-[15%] bottom-[12%] flex flex-col">
          <h2 style={{ fontFamily: theme.headingFont, fontSize: compact ? "8px" : "3.3cqw" }} className="font-bold">
            {slide.title}
          </h2>
          <div className="mt-[4%] overflow-hidden border" style={{ borderColor: theme.border }}>
            <div className="grid grid-cols-4" style={{ background: acc, color: "#fff", fontSize: compact ? "4px" : "1.2cqw" }}>
              {(slide.tableHeaders ?? ["Item", "Owner", "Target", "Status"]).slice(0, 4).map((h, i) => (
                <div key={i} className="px-[6%] py-[5%] font-bold">{h}</div>
              ))}
            </div>
            {(slide.tableRows ?? []).slice(0, 4).map((row, ri) => (
              <div
                key={ri}
                className="grid grid-cols-4 border-t"
                style={{
                  borderColor: theme.border,
                  background: ri % 2 === 0 ? bg : theme.surface,
                  fontSize: compact ? "4px" : "1.2cqw"
                }}
              >
                {row.slice(0, 4).map((cell, ci) => (
                  <div key={ci} className="truncate px-[6%] py-[5%]">{cell}</div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {slide.layout === "quote" && (
        <div className="absolute inset-x-[7%] top-[18%] bottom-[15%] flex flex-col justify-center">
          <div style={{ color: acc, fontSize: compact ? "16px" : "9cqw" }} className="font-serif leading-none">“</div>
          <blockquote style={{ fontFamily: theme.headingFont, fontSize: compact ? "8px" : "3.5cqw", lineHeight: 1.18 }} className="max-w-[88%] font-bold">
            {slide.title}
          </blockquote>
          <div style={{ background: acc }} className="mt-[4%] h-[0.4cqw] w-[8cqw]" />
          <div style={{ color: mut, fontSize: compact ? "4.5px" : "1.35cqw" }} className="mt-[2%] font-mono font-semibold">
            {slide.quoteAuthor || deck.author}
          </div>
        </div>
      )}

      {slide.layout === "closing" && (
        <>
          <div style={{ background: acc }} className="absolute inset-x-0 top-0 h-[2.2%]" />
          <div className="absolute inset-x-[6.5%] top-[28%] bottom-[14%] flex flex-col justify-between">
            <div>
              <div style={{ color: acc, fontSize: compact ? "4.5px" : "1.2cqw" }} className="font-mono font-bold uppercase tracking-[0.2em]">
                {slide.kicker || "END OF DECK"}
              </div>
              <h2 style={{ fontFamily: theme.headingFont, fontSize: compact ? "10px" : "4.8cqw" }} className="mt-[2%] font-bold">
                {slide.title}
              </h2>
              {slide.subtitle && (
                <p style={{ color: mut, fontSize: compact ? "5px" : "1.8cqw" }} className="mt-[2%] max-w-[72%]">{slide.subtitle}</p>
              )}
            </div>
            <div style={{ borderColor: theme.border, fontSize: compact ? "4px" : "1.25cqw" }} className="grid grid-cols-4 gap-2 border-t pt-[3%] font-mono font-semibold">
              {(slide.bullets ?? []).slice(0, 4).map((c, i) => <span key={i} className="truncate">{c}</span>)}
            </div>
          </div>
        </>
      )}

      {slide.layout === "bullets" && (
        <div className="absolute inset-x-[5.8%] top-[15%] bottom-[12%] flex flex-col">
          <h2 style={{ fontFamily: theme.headingFont, fontSize: compact ? "8px" : "3.3cqw" }} className="font-bold">
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p style={{ color: mut, fontSize: compact ? "4.5px" : "1.4cqw" }} className="mt-[0.8%]">{slide.subtitle}</p>
          )}
          <div className="mt-[4%] grid flex-1 grid-cols-[1.65fr_1fr] gap-[4%]">
            <ul className="space-y-[3.2%]">
              {(slide.bullets ?? []).map((b, i) => (
                <li key={i} style={{ fontSize: compact ? "4.5px" : "1.75cqw" }} className="flex items-start gap-[3%]">
                  <span style={{ color: acc }} className="font-bold">•</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <div style={{ background: theme.surface, borderColor: theme.border, borderTopColor: acc }} className="relative overflow-hidden border border-t-4 p-[8%]">
              {photo ? (
                <div className="flex h-full flex-col gap-[6%]">
                  <div className="aspect-[16/10] w-full overflow-hidden border" style={{ borderColor: theme.border }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo} alt="" className="h-full w-full object-cover" />
                  </div>
                  <p style={{ color: mut, fontSize: compact ? "3.8px" : "1.15cqw" }} className="leading-snug">
                    {slide.notes || slide.subtitle || deck.name}
                  </p>
                </div>
              ) : (
                <>
                  <div style={{ color: acc, fontSize: compact ? "4px" : "1.05cqw" }} className="font-mono font-bold uppercase tracking-[0.14em]">
                    KEY FOCUS
                  </div>
                  <p style={{ color: mut, fontSize: compact ? "4px" : "1.35cqw" }} className="mt-[8%] leading-relaxed">
                    {slide.notes || slide.subtitle || deck.name}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom footer */}
      {slide.layout !== "title" && !isSection && (
        <div
          style={{ borderColor: theme.border, color: mut, fontSize: compact ? "3.5px" : "0.95cqw" }}
          className="absolute inset-x-[5.8%] bottom-[3.2%] flex justify-between border-t pt-[1%] font-mono"
        >
          <span className="truncate">{deck.name}</span>
          <span>{deck.author}</span>
        </div>
      )}
    </div>
  );
}

export function SlidesStudioClient({ initialDeckId }: { initialDeckId?: string } = {}) {
  const [deck, setDeck] = useState<SlideDeck>(() => {
    const found = initialDeckId ? PRESENTATION_DECKS_50.find(d => d.id === initialDeckId) : undefined;
    return structuredClone(found ?? PRESENTATION_DECKS_50[0]);
  });
  const [savedDecks, setSavedDecks] = useState<SlideDeck[]>([]);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryQuery, setLibraryQuery] = useState("");
  const [libraryCat, setLibraryCat] = useState("All");
  const [presentMode, setPresentMode] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [status, setStatus] = useState("Ready — edit any slide, swap photos, switch themes, or export as PowerPoint (.pptx).");

  useEffect(() => {
    if (!initialDeckId) return;
    const found = PRESENTATION_DECKS_50.find(d => d.id === initialDeckId);
    if (found) {
      setDeck(structuredClone(found));
      setActiveSlideIdx(0);
    }
  }, [initialDeckId]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_DECKS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SlideDeck[];
        if (Array.isArray(parsed)) setSavedDecks(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!presentMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPresentMode(false);
      if (e.key === "ArrowRight" || e.key === " ") setActiveSlideIdx(i => Math.min(deck.slides.length - 1, i + 1));
      if (e.key === "ArrowLeft") setActiveSlideIdx(i => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [presentMode, deck.slides.length]);

  const theme = getSlideTheme(deck.themeId);
  const activeSlide = deck.slides[activeSlideIdx] ?? deck.slides[0];

  const categories = useMemo(() => {
    const set = new Set<string>(["All", "Saved"]);
    PRESENTATION_DECKS_50.forEach(d => set.add(d.category));
    return Array.from(set);
  }, []);

  const filteredDecks = useMemo(() => {
    const source = libraryCat === "Saved" ? savedDecks : [...savedDecks, ...PRESENTATION_DECKS_50];
    const q = libraryQuery.trim().toLowerCase();
    return source.filter(d => {
      if (libraryCat !== "All" && libraryCat !== "Saved" && d.category !== libraryCat) return false;
      if (!q) return true;
      return d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q) || d.author.toLowerCase().includes(q);
    });
  }, [savedDecks, libraryCat, libraryQuery]);

  function updateSlide(patch: Partial<SlideItem>) {
    setDeck(curr => ({
      ...curr,
      updatedAt: new Date().toISOString().slice(0, 10),
      slides: curr.slides.map((s, idx) => (idx === activeSlideIdx ? { ...s, ...patch } : s))
    }));
  }

  function addSlide(layout: SlideLayoutKind) {
    const created = createBlankSlide(layout, deck.slides.length + 1);
    setDeck(curr => {
      const next = [...curr.slides];
      next.splice(activeSlideIdx + 1, 0, created);
      return { ...curr, slides: next };
    });
    setActiveSlideIdx(i => i + 1);
    setStatus(`Added ${layout} slide.`);
  }

  function duplicateSlide(idx: number) {
    const target = deck.slides[idx];
    if (!target) return;
    const clone: SlideItem = { ...structuredClone(target), id: `sl-${Date.now()}` };
    setDeck(curr => {
      const next = [...curr.slides];
      next.splice(idx + 1, 0, clone);
      return { ...curr, slides: next };
    });
    setActiveSlideIdx(idx + 1);
  }

  function deleteSlide(idx: number) {
    if (deck.slides.length <= 1) return;
    setDeck(curr => ({ ...curr, slides: curr.slides.filter((_, i) => i !== idx) }));
    setActiveSlideIdx(i => Math.max(0, Math.min(i, deck.slides.length - 2)));
  }

  function moveSlide(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= deck.slides.length) return;
    setDeck(curr => {
      const next = [...curr.slides];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...curr, slides: next };
    });
    setActiveSlideIdx(target);
  }

  function saveDeck() {
    const saved: SlideDeck = {
      ...deck,
      id: deck.id.startsWith("saved-") ? deck.id : `saved-${Date.now()}`,
      updatedAt: new Date().toISOString().slice(0, 10)
    };
    const next = [saved, ...savedDecks.filter(d => d.id !== saved.id)];
    setSavedDecks(next);
    setDeck(saved);
    try {
      localStorage.setItem(SAVED_DECKS_KEY, JSON.stringify(next));
      setStatus(`Saved "${saved.name}" (${saved.slides.length} slides).`);
    } catch {
      setStatus("Could not save deck — browser storage may be full.");
    }
  }

  async function handleExportPptx() {
    setExporting(true);
    setStatus("Generating editable Microsoft PowerPoint (.pptx)…");
    try {
      const filename = await exportDeckToPptx(deck);
      setStatus(`Downloaded ${filename} (${deck.slides.length} editable PowerPoint slides).`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not export PowerPoint file.");
    } finally {
      setExporting(false);
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify({ format: "drix-slide-deck", version: 1, deck }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${deck.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "drix-deck"}.drixdeck.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus("Exported editable .drixdeck.json file.");
  }

  async function handleImportJson(file?: File) {
    if (!file) return;
    try {
      const parsed = parseSlideDeckJson(await file.text());
      setDeck(parsed);
      setActiveSlideIdx(0);
      setStatus(`Imported "${parsed.name}" (${parsed.slides.length} slides).`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not import presentation file.");
    }
  }

  return (
    <div className="space-y-2.5">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <Presentation className="h-4 w-4 text-[#ed1c2b] shrink-0" />
          <input
            value={deck.name}
            onChange={e => setDeck(curr => ({ ...curr, name: e.target.value }))}
            className="h-8 w-64 rounded border border-[#2a2a2e] bg-[#09090b] px-2.5 text-[12.5px] font-semibold text-white"
          />
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded border border-[#343438] bg-[#18181b] px-3 text-[11.5px] font-medium text-white hover:border-[#ed1c2b] cursor-pointer"
          >
            <FolderOpen className="h-3.5 w-3.5" /> 50 Decks Library
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded border border-[#2e2e32] bg-[#161618] px-2.5 text-[11px] text-[#d4d4d8] hover:text-white">
            <FileUp className="h-3.5 w-3.5" /> Import
            <input type="file" accept=".json,.drixdeck.json" className="hidden" onChange={e => { void handleImportJson(e.target.files?.[0]); e.currentTarget.value = ""; }} />
          </label>
          <button type="button" onClick={saveDeck} className="inline-flex h-8 items-center gap-1.5 rounded border border-[#2e2e32] bg-[#161618] px-3 text-[11.5px] font-medium text-white hover:bg-[#222226] cursor-pointer">
            <Save className="h-3.5 w-3.5" /> Save Deck
          </button>
          <button type="button" onClick={handleExportJson} className="inline-flex h-8 items-center gap-1.5 rounded border border-[#2e2e32] bg-[#161618] px-2.5 text-[11px] text-[#d4d4d8] hover:text-white cursor-pointer">
            .drixdeck
          </button>
          <button type="button" onClick={() => setPresentMode(true)} className="inline-flex h-8 items-center gap-1.5 rounded border border-[#3a3a40] bg-[#1c1c20] px-3 text-[11.5px] font-medium text-white hover:border-white cursor-pointer">
            <Play className="h-3.5 w-3.5" /> Present
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportPptx()}
            className="inline-flex h-8 items-center gap-1.5 rounded bg-[#c91522] px-3.5 text-[11.5px] font-semibold text-white hover:bg-[#ed1c2b] disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> {exporting ? "Exporting…" : "Export .PPTX"}
          </button>
        </div>
      </div>

      {/* 3-Zone Slides Workspace */}
      <div className="grid items-start gap-2.5 xl:grid-cols-[248px_minmax(0,1fr)_284px]">
        {/* Left: Slide Thumbnail Strip */}
        <aside className="flex max-h-[calc(100vh-180px)] flex-col rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] p-2.5 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9a9aa0]">Slides ({deck.slides.length})</span>
            <button
              type="button"
              onClick={() => addSlide("bullets")}
              className="inline-flex items-center gap-1 rounded bg-[#c91522] px-2 py-1 text-[10px] font-semibold text-white hover:bg-[#ed1c2b] cursor-pointer"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {deck.slides.map((sl, idx) => (
              <div
                key={sl.id}
                onClick={() => setActiveSlideIdx(idx)}
                className={`group rounded border p-1 cursor-pointer transition ${
                  idx === activeSlideIdx ? "border-[#ed1c2b] bg-[#1a1113]" : "border-[#252529] bg-[#141417] hover:border-[#484850]"
                }`}
              >
                <div className="overflow-hidden rounded-[2px]">
                  <SlidePreview deck={deck} slide={sl} slideIndex={idx} totalSlides={deck.slides.length} theme={theme} compact />
                </div>
                <div className="mt-1 flex items-center justify-between px-0.5 text-[9.5px] text-[#9a9aa0]">
                  <span className="truncate font-mono">{idx + 1}. {sl.layout}</span>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                    <button type="button" onClick={e => { e.stopPropagation(); moveSlide(idx, -1); }} className="p-0.5 hover:text-white cursor-pointer"><ArrowUp className="h-2.5 w-2.5" /></button>
                    <button type="button" onClick={e => { e.stopPropagation(); moveSlide(idx, 1); }} className="p-0.5 hover:text-white cursor-pointer"><ArrowDown className="h-2.5 w-2.5" /></button>
                    <button type="button" onClick={e => { e.stopPropagation(); duplicateSlide(idx); }} className="p-0.5 hover:text-white cursor-pointer"><Copy className="h-2.5 w-2.5" /></button>
                    <button type="button" onClick={e => { e.stopPropagation(); deleteSlide(idx); }} className="p-0.5 hover:text-[#ed1c2b] cursor-pointer"><Trash2 className="h-2.5 w-2.5" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-[#222226] pt-2">
            <select
              onChange={e => {
                if (e.target.value) {
                  addSlide(e.target.value as SlideLayoutKind);
                  e.target.value = "";
                }
              }}
              defaultValue=""
              className="h-7 w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] px-2 text-[10.5px] text-[#d4d4d8]"
            >
              <option value="">+ Add specific slide layout…</option>
              {SLIDE_LAYOUT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </aside>

        {/* Center: Live 16:9 Slide Stage */}
        <section className="space-y-2.5 min-w-0">
          <div className="overflow-hidden rounded-lg border border-[#26262a] bg-[#08080a] p-5 sm:p-8">
            <div className="mx-auto max-w-[960px] overflow-hidden rounded-[2px] shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
              <SlidePreview deck={deck} slide={activeSlide} slideIndex={activeSlideIdx} totalSlides={deck.slides.length} theme={theme} />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] px-3 py-2 text-[11px] text-[#8a8a8a]">
            <span className="truncate">{status}</span>
            <div className="flex items-center gap-2 font-mono text-[10.5px]">
              <button type="button" onClick={() => setActiveSlideIdx(i => Math.max(0, i - 1))} disabled={activeSlideIdx === 0} className="rounded border border-[#2e2e32] p-1 text-white disabled:opacity-35 cursor-pointer"><ChevronLeft className="h-3.5 w-3.5" /></button>
              <span>Slide {activeSlideIdx + 1} / {deck.slides.length}</span>
              <button type="button" onClick={() => setActiveSlideIdx(i => Math.min(deck.slides.length - 1, i + 1))} disabled={activeSlideIdx >= deck.slides.length - 1} className="rounded border border-[#2e2e32] p-1 text-white disabled:opacity-35 cursor-pointer"><ChevronRight className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        </section>

        {/* Right: Slide Inspector & Theme Picker */}
        <aside className="max-h-[calc(100vh-180px)] space-y-3 overflow-y-auto rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9a9aa0]">Slide Inspector</div>

          <label className="block space-y-1 text-[10px] text-[#98a3b3]">
            Layout
            <select
              value={activeSlide.layout}
              onChange={e => updateSlide({ layout: e.target.value as SlideLayoutKind })}
              className="h-8 w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] px-2 text-[11.5px] text-white"
            >
              {SLIDE_LAYOUT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>

          <label className="block space-y-1 text-[10px] text-[#98a3b3]">
            Kicker / Section Tag
            <input value={activeSlide.kicker} onChange={e => updateSlide({ kicker: e.target.value })} className="h-8 w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] px-2 text-[11.5px] text-white" />
          </label>

          <label className="block space-y-1 text-[10px] text-[#98a3b3]">
            Slide Title
            <input value={activeSlide.title} onChange={e => updateSlide({ title: e.target.value })} className="h-8 w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] px-2 text-[12px] font-semibold text-white" />
          </label>

          <label className="block space-y-1 text-[10px] text-[#98a3b3]">
            Subtitle
            <textarea value={activeSlide.subtitle} onChange={e => updateSlide({ subtitle: e.target.value })} rows={2} className="w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] p-2 text-[11.5px] text-white" />
          </label>

          {(activeSlide.layout === "bullets" || activeSlide.layout === "agenda" || activeSlide.layout === "timeline" || activeSlide.layout === "closing") && (
            <label className="block space-y-1 text-[10px] text-[#98a3b3]">
              Items (one per line)
              <textarea
                value={(activeSlide.bullets ?? []).join("\n")}
                onChange={e => updateSlide({ bullets: e.target.value.split("\n") })}
                rows={4}
                className="w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] p-2 text-[11px] text-white"
              />
            </label>
          )}

          {activeSlide.layout === "comparison" && (
            <div className="space-y-2">
              <label className="block space-y-1 text-[10px] text-[#98a3b3]">
                Left Column Heading
                <input value={activeSlide.leftHeading ?? ""} onChange={e => updateSlide({ leftHeading: e.target.value })} className="h-7 w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] px-2 text-[11px] text-white" />
              </label>
              <label className="block space-y-1 text-[10px] text-[#98a3b3]">
                Left Points (one per line)
                <textarea value={(activeSlide.leftItems ?? []).join("\n")} onChange={e => updateSlide({ leftItems: e.target.value.split("\n") })} rows={3} className="w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] p-2 text-[11px] text-white" />
              </label>
              <label className="block space-y-1 text-[10px] text-[#98a3b3]">
                Right Column Heading
                <input value={activeSlide.rightHeading ?? ""} onChange={e => updateSlide({ rightHeading: e.target.value })} className="h-7 w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] px-2 text-[11px] text-white" />
              </label>
              <label className="block space-y-1 text-[10px] text-[#98a3b3]">
                Right Points (one per line)
                <textarea value={(activeSlide.rightItems ?? []).join("\n")} onChange={e => updateSlide({ rightItems: e.target.value.split("\n") })} rows={3} className="w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] p-2 text-[11px] text-white" />
              </label>
            </div>
          )}

          <label className="block space-y-1 text-[10px] text-[#98a3b3]">
            Speaker Notes (exported to .pptx)
            <textarea value={activeSlide.notes ?? ""} onChange={e => updateSlide({ notes: e.target.value })} rows={2} className="w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] p-2 text-[11px] text-white" />
          </label>

          {/* Cover Architecture Picker (5 Distinct Styles) */}
          <label className="block space-y-1 text-[10px] text-[#98a3b3]">
            Cover Layout Style (5 Architectures)
            <select
              value={deck.coverVariant ?? theme.defaultCover}
              onChange={e => setDeck(curr => ({ ...curr, coverVariant: e.target.value as SlideCoverVariant }))}
              className="h-8 w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] px-2 text-[11.5px] text-white"
            >
              <option value="oversized-index">Oversized Swiss Index (01)</option>
              <option value="split-block">Color-Block Split (62/38)</option>
              <option value="centered-editorial">Centered Gallery Frame</option>
              <option value="bold-poster">Bold Display Poster</option>
              <option value="left-rail">Executive Left Accent Rail</option>
            </select>
          </label>

          {/* Real Editorial Photo Swapper */}
          <label className="block space-y-1 text-[10px] text-[#98a3b3]">
            Cover / Editorial Photo
            <select
              value={activeSlide.photoSrc || deck.coverPhotoSrc || ""}
              onChange={e => {
                const src = e.target.value || undefined;
                if (activeSlide.layout === "title") {
                  setDeck(curr => ({
                    ...curr,
                    coverPhotoSrc: src,
                    slides: curr.slides.map((s, idx) => (idx === activeSlideIdx ? { ...s, photoSrc: src } : s))
                  }));
                } else {
                  updateSlide({ photoSrc: src });
                }
              }}
              className="h-8 w-full rounded border border-[#2a2a2e] bg-[#0b0b0c] px-2 text-[11px] text-white"
            >
              <option value="">No photo (pure typography)</option>
              {STUDIO_TEMPLATE_PHOTOS.slice(0, 60).map(ph => (
                <option key={ph.id} value={ph.src}>{ph.name} ({ph.category})</option>
              ))}
            </select>
          </label>

          {/* 12 Editorial Themes */}
          <div className="space-y-2 border-t border-[#222226] pt-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9a9aa0]">Deck Theme (12)</div>
            <div className="grid grid-cols-2 gap-1.5">
              {SLIDE_THEMES.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDeck(curr => ({ ...curr, themeId: t.id as SlideThemeId }))}
                  className={`rounded border p-1.5 text-left cursor-pointer ${deck.themeId === t.id ? "border-[#ed1c2b] bg-[#1e1214]" : "border-[#28282c] bg-[#141417] hover:border-[#484850]"}`}
                >
                  <div className="flex h-3.5 overflow-hidden rounded-[2px]">
                    <span className="flex-1" style={{ background: t.background }} />
                    <span className="flex-1" style={{ background: t.surface }} />
                    <span className="flex-1" style={{ background: t.accent }} />
                    <span className="flex-1" style={{ background: t.foreground }} />
                  </div>
                  <div className="mt-1 truncate text-[9.5px] font-medium text-[#d4d4d8]">{t.name}</div>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* 50 Presentation Decks Library Modal */}
      {libraryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="flex max-h-[86vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-[#2c2c32] bg-[#0e0e10] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#222226] px-5 py-3.5">
              <div>
                <div className="text-[14px] font-semibold text-white">Presentation Deck Library (50 Ready-Made Decks)</div>
                <div className="text-[11px] text-[#8a8a8a]">Every deck contains 6 editable slides & exports directly to Microsoft PowerPoint (.pptx)</div>
              </div>
              <button type="button" onClick={() => setLibraryOpen(false)} className="rounded p-1.5 text-[#a3a3a3] hover:bg-[#1e1e22] hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-b border-[#1f1f23] px-5 py-3">
              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e7786]" />
                <input value={libraryQuery} onChange={e => setLibraryQuery(e.target.value)} placeholder="Search decks…" className="h-8 w-full rounded border border-[#2a2a2e] bg-[#09090b] pl-8 pr-2.5 text-[11.5px] text-white" />
              </div>
              <div className="flex flex-wrap gap-1">
                {categories.map(c => (
                  <button key={c} type="button" onClick={() => setLibraryCat(c)} className={`rounded px-2 py-1 text-[10px] font-medium cursor-pointer ${libraryCat === c ? "bg-[#c91522] text-white" : "bg-[#1a1a1e] text-[#a3a3a3] hover:text-white"}`}>{c}</button>
                ))}
              </div>
            </div>
            <div className="grid flex-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDecks.map(d => {
                const t = getSlideTheme(d.themeId);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setDeck(structuredClone(d));
                      setActiveSlideIdx(0);
                      setLibraryOpen(false);
                      setStatus(`Loaded deck "${d.name}" (${d.slides.length} slides).`);
                    }}
                    className="overflow-hidden rounded-lg border border-[#28282c] bg-[#141417] text-left transition hover:border-[#ed1c2b] cursor-pointer"
                  >
                    <SlidePreview deck={d} slide={d.slides[0]} slideIndex={0} totalSlides={d.slides.length} theme={t} compact />
                    <div className="p-2.5">
                      <div className="truncate text-[12px] font-semibold text-white">{d.name}</div>
                      <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#8a8a8a]">
                        <span>{d.category} · {t.name}</span>
                        <span className="font-mono">{d.slides.length} slides</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Slideshow Presenter Mode */}
      {presentMode && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
          <div className="flex flex-1 items-center justify-center p-6">
            <div className="w-full max-w-[1360px] overflow-hidden shadow-2xl">
              <SlidePreview deck={deck} slide={activeSlide} slideIndex={activeSlideIdx} totalSlides={deck.slides.length} theme={theme} />
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-[#1e1e22] bg-[#0a0a0c] px-6 py-2.5 text-[11px] text-[#a3a3a3]">
            <span>{deck.name} · Arrow keys to navigate · Esc to exit</span>
            <div className="flex items-center gap-3 font-mono">
              <button type="button" onClick={() => setActiveSlideIdx(i => Math.max(0, i - 1))} className="rounded border border-[#2e2e32] px-2.5 py-1 text-white cursor-pointer">Prev</button>
              <span>{activeSlideIdx + 1} / {deck.slides.length}</span>
              <button type="button" onClick={() => setActiveSlideIdx(i => Math.min(deck.slides.length - 1, i + 1))} className="rounded border border-[#2e2e32] px-2.5 py-1 text-white cursor-pointer">Next</button>
              <button type="button" onClick={() => setPresentMode(false)} className="rounded bg-[#c91522] px-3 py-1 font-semibold text-white cursor-pointer">Exit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
