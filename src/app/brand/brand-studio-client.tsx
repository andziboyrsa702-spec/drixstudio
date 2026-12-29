"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowDownToLine,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileImage,
  Grid3X3,
  History,
  Image as ImageIcon,
  Layers3,
  LayoutGrid,
  Moon,
  Palette,
  Plus,
  Radio,
  Redo2,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Sun,
  Trash2,
  Type,
  Undo2
} from "lucide-react";
import {
  brandStatusLabel,
  buildTypeScale,
  computeBrandHealthScore,
  contrastRatio,
  DEFAULT_BRAND_IDENTITY,
  diffBrandSnapshots,
  normalizeBrandIdentity,
  resolveFontStack,
  TYPE_SCALE_RATIOS,
  type BrandAssetRole,
  type BrandGraphicTemplate,
  type BrandIdentity,
  type BrandKit,
  type BrandLogoAsset,
  type BrandStatus,
  type BrandVersion
} from "@/lib/brand-engine";
import { CURATED_FONT_PAIRINGS } from "@/lib/brand-artboards";
import { ensureDRIXFontLoaded } from "@/lib/drix-fonts-textures";
import { DrixFontPicker } from "@/components/drix-font-picker";
import { BrandArtboardStudio } from "@/components/brand/brand-artboard-studio";
import { BrandBookPanel } from "@/components/brand/brand-book-panel";
import { BrandColorLab } from "@/components/brand/brand-color-lab";
import { BrandExportCenter } from "@/components/brand/brand-export-center";
import { BrandGuardianPanel } from "@/components/brand/brand-guardian-panel";
import { BrandIntelligencePanel } from "@/components/brand/brand-intelligence-panel";
import { BrandLogoVault } from "@/components/brand/brand-logo-vault";
import { BrandPatternStudio } from "@/components/brand/brand-pattern-studio";

const SECTIONS = [
  ["overview", "Overview", Palette],
  ["guardian", "Consistency review", ShieldAlert],
  ["brand-book", "Living Brand Book", BookOpen],
  ["artboards", "Brand world (15)", LayoutGrid],
  ["strategy", "Gradients & voice", Layers3],
  ["identity", "Identity builder", Layers3],
  ["logos", "Asset vault", ImageIcon],
  ["colours", "Colour studio", Palette],
  ["patterns", "Patterns & grids", Grid3X3],
  ["type", "Typography", Type],
  ["broadcast", "Broadcast monitor", Radio],
  ["templates", "Templates vault", FileImage],
  ["guidelines", "Guidelines", BookOpen],
  ["governance", "Approvals & diffs", ShieldCheck],
  ["export", "Export centre", ArrowDownToLine]
] as const;

type Section = (typeof SECTIONS)[number][0];

const SIDEBAR_GROUPS: Array<{ title: string; ids: Section[] }> = [
  { title: "FOUNDATION", ids: ["overview", "identity", "colours", "type", "strategy", "patterns"] },
  { title: "LIBRARY", ids: ["logos", "artboards", "templates", "brand-book", "guidelines"] },
  { title: "REVIEW & DELIVER", ids: ["guardian", "broadcast", "governance", "export"] }
];

const TEMPLATE_PRESETS: Array<[string, string]> = [
  ["Broadcast", "lower-third"],
  ["Broadcast", "ticker"],
  ["News", "breaking-news"],
  ["Sports", "scoreboard"],
  ["Events", "title-card"],
  ["Social", "square-post"],
  ["Social", "vertical-story"],
  ["Podcast", "guest-intro"]
];

function serializeKit(kit: BrandKit | null): string {
  if (!kit) return "";
  return JSON.stringify({
    name: kit.name,
    description: kit.description,
    status: kit.status,
    project_id: kit.project_id,
    review_note: kit.review_note,
    identity: kit.identity
  });
}

export function BrandStudioClient({
  projects,
  initialLogos,
  initialKits,
  initialTemplates,
  initialVersions,
  userId
}: {
  projects: { id: string; name: string }[];
  initialLogos: BrandLogoAsset[];
  initialKits: BrandKit[];
  initialTemplates: BrandGraphicTemplate[];
  initialVersions: BrandVersion[];
  userId: string;
}) {
  const [kits, setKits] = useState<BrandKit[]>(initialKits);
  const [savedSnapshots, setSavedSnapshots] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialKits.map((k) => [k.id, serializeKit(k)]))
  );
  const [activeId, setActiveId] = useState(initialKits[0]?.id ?? "");
  const [section, setSection] = useState<Section>("overview");
  const [logos, setLogos] = useState<BrandLogoAsset[]>(initialLogos);
  const [templates, setTemplates] = useState<BrandGraphicTemplate[]>(initialTemplates);
  const [versions, setVersions] = useState<BrandVersion[]>(initialVersions);
  const [selectedLogo, setSelectedLogo] = useState(initialLogos[0]?.id ?? "");
  const [projectId, setProjectId] = useState(initialKits[0]?.project_id ?? projects[0]?.id ?? "");
  const [kitSearch, setKitSearch] = useState("");
  const [templateSearch, setTemplateSearch] = useState("");
  const [templateCategory, setTemplateCategory] = useState("All");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Ready.");
  const [copyState, setCopyState] = useState("");
  const [previewBg, setPreviewBg] = useState<"dark" | "light" | "alpha" | "key">("dark");
  const [previewRatio, setPreviewRatio] = useState<"16:9" | "9:16">("16:9");
  const [showSafeZones, setShowSafeZones] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedVersionId, setExpandedVersionId] = useState<string | null>(null);
  const [workspaceTheme, setWorkspaceTheme] = useState<"dark" | "light">("dark");
  const [undoStack, setUndoStack] = useState<BrandIdentity[]>([]);
  const [redoStack, setRedoStack] = useState<BrandIdentity[]>([]);

  const active = useMemo(() => kits.find((k) => k.id === activeId) ?? null, [kits, activeId]);
  const isDirty = active ? serializeKit(active) !== (savedSnapshots[active.id] ?? "") : false;

  const visibleKits = useMemo(() => {
    const q = kitSearch.trim().toLowerCase();
    return q ? kits.filter((k) => k.name.toLowerCase().includes(q) || k.description.toLowerCase().includes(q)) : kits;
  }, [kits, kitSearch]);

  const activeTemplates = useMemo(() => {
    if (!active) return [];
    const q = templateSearch.trim().toLowerCase();
    return templates.filter((t) => {
      if (t.brand_kit_id !== active.id) return false;
      if (templateCategory !== "All" && t.category !== templateCategory) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [templates, active, templateSearch, templateCategory]);

  const activeVersions = useMemo(
    () => (active ? versions.filter((v) => v.brand_kit_id === active.id && v.snapshot) : []),
    [versions, active]
  );

  // Mirror helper for Graphics Designer & Live Studio bridge.
  const syncBridge = useCallback(
    (sourceKits: BrandKit[] = kits) => {
      try {
        localStorage.setItem(
          "drix_brand_kits_v1",
          JSON.stringify(
            sourceKits.map((k) => ({
              id: k.id,
              name: k.name,
              primaryColor: k.identity.primaryColor,
              accentColor: k.identity.accentColor,
              surfaceColor: k.identity.surfaceColor,
              textColor: k.identity.textColor,
              fontFamily: k.identity.fontFamily,
              lowerThirdTitle: k.identity.lowerThirdTitle,
              lowerThirdSubtitle: k.identity.lowerThirdSubtitle,
              watermarkPosition: k.identity.watermarkPosition,
              watermarkOpacity: k.identity.watermarkOpacity
            }))
          )
        );
        setStatusMessage(`Synced ${sourceKits.length} brand identity record(s) to Live & Graphics Studios.`);
      } catch {
        setStatusMessage("Browser storage unavailable for studio bridge sync.");
      }
    },
    [kits]
  );

  // One-time migration for legacy local-only kits.
  useEffect(() => {
    if (initialKits.length) return;
    let cancelled = false;
    async function migrateLegacyKits() {
      try {
        const raw = window.localStorage.getItem("drix_brand_kits_v1");
        if (!raw) return;
        const legacy = JSON.parse(raw) as Array<Record<string, unknown>>;
        if (!Array.isArray(legacy) || !legacy.length) return;
        const rows = legacy.slice(0, 25).map((old) => ({
          owner_id: userId,
          project_id: null,
          name: typeof old.name === "string" ? old.name.slice(0, 120) : "Imported Brand Identity",
          description: "Migrated from this browser's previous Brand Library.",
          status: "draft",
          version: 1,
          identity_data: normalizeBrandIdentity({
            ...DEFAULT_BRAND_IDENTITY,
            primaryColor: typeof old.primaryColor === "string" ? old.primaryColor : DEFAULT_BRAND_IDENTITY.primaryColor,
            accentColor: typeof old.accentColor === "string" ? old.accentColor : DEFAULT_BRAND_IDENTITY.accentColor,
            surfaceColor: typeof old.surfaceColor === "string" ? old.surfaceColor : DEFAULT_BRAND_IDENTITY.surfaceColor,
            textColor: typeof old.textColor === "string" ? old.textColor : DEFAULT_BRAND_IDENTITY.textColor,
            fontFamily: typeof old.fontFamily === "string" ? old.fontFamily : DEFAULT_BRAND_IDENTITY.fontFamily,
            lowerThirdTitle: typeof old.lowerThirdTitle === "string" ? old.lowerThirdTitle : DEFAULT_BRAND_IDENTITY.lowerThirdTitle,
            lowerThirdSubtitle: typeof old.lowerThirdSubtitle === "string" ? old.lowerThirdSubtitle : DEFAULT_BRAND_IDENTITY.lowerThirdSubtitle,
            watermarkPosition:
              old.watermarkPosition === "top-left" ||
              old.watermarkPosition === "top-right" ||
              old.watermarkPosition === "bottom-left" ||
              old.watermarkPosition === "bottom-right"
                ? old.watermarkPosition
                : DEFAULT_BRAND_IDENTITY.watermarkPosition,
            watermarkOpacity:
              typeof old.watermarkOpacity === "number" ? old.watermarkOpacity : DEFAULT_BRAND_IDENTITY.watermarkOpacity
          })
        }));
        const { data, error } = await createClient()
          .from("brand_kits")
          .insert(rows)
          .select("id,name,description,status,version,project_id,identity_data,review_note,updated_at");
        if (error) throw error;
        if (cancelled || !data?.length) return;
        const migrated: BrandKit[] = data.map((row) => ({
          id: row.id,
          name: row.name,
          description: row.description,
          status: row.status,
          version: row.version,
          project_id: row.project_id,
          identity: normalizeBrandIdentity(row.identity_data as Partial<BrandIdentity>),
          review_note: row.review_note ?? "",
          updated_at: row.updated_at ?? null
        }));
        setKits(migrated);
        setSavedSnapshots(Object.fromEntries(migrated.map((k) => [k.id, serializeKit(k)])));
        setActiveId(migrated[0].id);
        setStatusMessage(`Imported ${migrated.length} browser brand kit(s) into cloud storage.`);
      } catch (error) {
        if (!cancelled) {
          setStatusMessage(`Legacy kit import could not complete: ${error instanceof Error ? error.message : "Unknown error"}`);
        }
      }
    }
    void migrateLegacyKits();
    return () => {
      cancelled = true;
    };
  }, [initialKits.length, userId]);

  // Warn before leaving tab with unsaved changes.
  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  function copy(value: string, label?: string) {
    void navigator.clipboard.writeText(value);
    setCopyState(value);
    if (label) setStatusMessage(`Copied ${label}.`);
    window.setTimeout(() => setCopyState(""), 1400);
  }

  const undoIdentity = useCallback(() => {
    if (!active || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [active.identity, ...s].slice(0, 30));
    setKits((curr) => curr.map((k) => (k.id === active.id ? { ...k, identity: prev } : k)));
    setStatusMessage("Undid last brand identity change.");
  }, [active, undoStack]);

  const redoIdentity = useCallback(() => {
    if (!active || redoStack.length === 0) return;
    const next = redoStack[0];
    setRedoStack((s) => s.slice(1));
    setUndoStack((s) => [...s.slice(-29), active.identity]);
    setKits((curr) => curr.map((k) => (k.id === active.id ? { ...k, identity: next } : k)));
    setStatusMessage("Redid brand identity change.");
  }, [active, redoStack]);

  useEffect(() => {
    function onUndoRedoKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT");
      if (typing) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redoIdentity();
        else undoIdentity();
      }
    }
    window.addEventListener("keydown", onUndoRedoKey);
    return () => window.removeEventListener("keydown", onUndoRedoKey);
  }, [undoIdentity, redoIdentity]);

  function patchIdentity(patch: Partial<BrandIdentity>) {
    if (!active) return;
    setUndoStack((s) => [...s.slice(-29), active.identity]);
    setRedoStack([]);
    setKits((current) =>
      current.map((k) => {
        if (k.id !== active.id) return k;
        const next: BrandIdentity = { ...k.identity, ...patch };
        const colourRoles: Array<[keyof Pick<BrandIdentity, "primaryColor" | "accentColor" | "surfaceColor" | "textColor">, string]> = [
          ["primaryColor", "primary"],
          ["accentColor", "accent"],
          ["surfaceColor", "surface"],
          ["textColor", "text"]
        ];
        if (patch.palette) {
          for (const [field, role] of colourRoles) {
            const match = patch.palette.find((token) => token.role === role || token.name.toLowerCase() === role);
            if (match) next[field] = match.hex;
          }
        } else {
          next.palette = [...k.identity.palette];
          for (const [field, role] of colourRoles) {
            if (patch[field]) {
              const index = next.palette.findIndex((token) => token.role === role || token.name.toLowerCase() === role);
              if (index >= 0) next.palette[index] = { ...next.palette[index], hex: patch[field] as string };
            }
          }
        }
        return { ...k, identity: next };
      })
    );
  }

  function patchKit(patch: Partial<BrandKit>) {
    if (!active) return;
    setKits((current) => current.map((k) => (k.id === active.id ? { ...k, ...patch } : k)));
  }

  async function createKit(base?: BrandKit) {
    const supabase = createClient();
    const row = {
      owner_id: userId,
      project_id: (base ? base.project_id : projectId) || null,
      name: base ? `${base.name} (Copy)`.slice(0, 120) : "New Brand Identity",
      description: base ? base.description : "",
      status: "draft" as BrandStatus,
      identity_data: base ? base.identity : DEFAULT_BRAND_IDENTITY,
      version: 1
    };
    const { data, error } = await supabase.from("brand_kits").insert(row).select("*").single();
    if (error || !data) {
      setStatusMessage(`Could not create identity: ${error?.message ?? "Unknown error"}`);
      return;
    }
    const created: BrandKit = {
      id: data.id,
      name: data.name,
      description: data.description,
      status: data.status,
      version: data.version,
      project_id: data.project_id,
      identity: normalizeBrandIdentity(data.identity_data as Partial<BrandIdentity>),
      review_note: data.review_note ?? "",
      updated_at: data.updated_at ?? null
    };
    const nextKits = [created, ...kits];
    setKits(nextKits);
    setSavedSnapshots((prev) => ({ ...prev, [created.id]: serializeKit(created) }));
    setActiveId(created.id);
    if (!base) setSection("identity");
    syncBridge(nextKits);
    setStatusMessage(base ? `Duplicated "${base.name}".` : "Created new cloud brand identity.");
  }

  async function deleteKit(id: string) {
    const target = kits.find((k) => k.id === id);
    if (!target) return;
    const { error } = await createClient().from("brand_kits").delete().eq("id", id).eq("owner_id", userId);
    if (error) {
      setStatusMessage(`Delete failed: ${error.message}`);
      return;
    }
    const remaining = kits.filter((k) => k.id !== id);
    setKits(remaining);
    setTemplates((prev) => prev.filter((t) => t.brand_kit_id !== id));
    setVersions((prev) => prev.filter((v) => v.brand_kit_id !== id));
    if (activeId === id) setActiveId(remaining[0]?.id ?? "");
    setConfirmDeleteId(null);
    syncBridge(remaining);
    setStatusMessage(`Deleted "${target.name}".`);
  }

  const saveKit = useCallback(async () => {
    if (!active || saving) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const nextVersion = active.version + 1;
      const nowIso = new Date().toISOString();
      const { error } = await supabase
        .from("brand_kits")
        .update({
          name: active.name,
          description: active.description,
          status: active.status,
          identity_data: active.identity,
          version: nextVersion,
          project_id: active.project_id,
          review_note: active.review_note,
          updated_at: nowIso
        })
        .eq("id", active.id)
        .eq("owner_id", userId)
        .select("id")
        .single();
      if (error) throw error;

      const updated: BrandKit = { ...active, version: nextVersion, updated_at: nowIso };
      const nextKits = kits.map((k) => (k.id === active.id ? updated : k));
      setKits(nextKits);
      setSavedSnapshots((prev) => ({ ...prev, [updated.id]: serializeKit(updated) }));

      const { data: history } = await supabase
        .from("brand_kit_versions")
        .select("id,brand_kit_id,version,snapshot,created_at")
        .eq("brand_kit_id", active.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (history) {
        setVersions((current) => [...history.filter((row) => !current.some((v) => v.id === row.id)), ...current].slice(0, 120));
      }

      syncBridge(nextKits);
      setStatusMessage(`Saved ${active.name} · v${nextVersion}`);
    } catch (e) {
      setStatusMessage(`Save failed: ${e instanceof Error ? e.message : "Unknown error"}`);
    } finally {
      setSaving(false);
    }
  }, [active, kits, saving, syncBridge, userId]);

  // Ctrl+S / Cmd+S shortcut.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveKit();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saveKit]);

  async function uploadLogo(file: File, role: Exclude<BrandAssetRole, "all">) {
    if (!projectId) {
      setStatusMessage("Choose a project before uploading an asset.");
      return;
    }
    const allowed = ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type) || file.size > 15 * 1024 * 1024) {
      setStatusMessage("Use PNG, JPEG or WebP files up to 15 MB.");
      return;
    }
    setUploading(true);
    try {
      const supabase = createClient();
      const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-100);
      const path = `${projectId}/brand-${crypto.randomUUID()}-${safe}`;
      const { error: uploadError } = await supabase.storage
        .from("project-media")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const { data, error } = await supabase
        .from("media_assets")
        .insert({
          project_id: projectId,
          uploaded_by: userId,
          bucket_id: "project-media",
          object_path: path,
          original_filename: file.name,
          media_type: "image",
          mime_type: file.type,
          size_bytes: file.size,
          metadata: { folder: "Brand Library", brand_kit_id: active?.id ?? null, asset_role: role }
        })
        .select("id,project_id,original_filename,mime_type,size_bytes,metadata")
        .single();
      if (error || !data) throw error ?? new Error("Asset metadata could not be saved");
      const { data: signed } = await supabase.storage.from("project-media").createSignedUrl(path, 3600);
      setLogos((current) => [
        {
          ...data,
          metadata: (data.metadata ?? {}) as Record<string, unknown>,
          projectName: projects.find((p) => p.id === projectId)?.name ?? "Project",
          signedUrl: signed?.signedUrl ?? null
        },
        ...current
      ]);
      setSelectedLogo(data.id);
      setStatusMessage(`Uploaded ${file.name} (${role}).`);
    } catch (e) {
      setStatusMessage(`Upload failed: ${e instanceof Error ? e.message : "Unknown error"}`);
    } finally {
      setUploading(false);
    }
  }

  async function updateAssetRole(assetId: string, role: Exclude<BrandAssetRole, "all">) {
    const existing = logos.find((l) => l.id === assetId);
    if (!existing) return;
    const nextMeta = { ...(existing.metadata ?? {}), asset_role: role };
    const { error } = await createClient()
      .from("media_assets")
      .update({ metadata: nextMeta })
      .eq("id", assetId);
    if (error) {
      setStatusMessage(`Could not update asset role: ${error.message}`);
      return;
    }
    setLogos((current) => current.map((l) => (l.id === assetId ? { ...l, metadata: nextMeta } : l)));
    setStatusMessage(`Tagged ${existing.original_filename} as ${role}.`);
  }

  function applyExtractedPalette(hexes: string[]) {
    if (!active || !hexes.length) return;
    const nextTokens = hexes.slice(0, 6).map((hex, idx) => ({
      name:
        idx === 0 ? "Primary" : idx === 1 ? "Accent" : idx === 2 ? "Surface" : idx === 3 ? "Text" : `Support ${idx - 3}`,
      hex,
      role: idx === 0 ? "primary" : idx === 1 ? "accent" : idx === 2 ? "surface" : idx === 3 ? "text" : "support"
    }));
    patchIdentity({ palette: nextTokens });
    setSection("colours");
    setStatusMessage(`Applied ${nextTokens.length} extracted colour(s) to palette. Review contrast and save.`);
  }

  async function createTemplate(category: string, variant: string) {
    if (!active) {
      setStatusMessage("Create a brand identity first.");
      return;
    }
    const categoryMap: Record<string, "Church" | "News" | "Sports" | "Podcast" | "Corporate" | "Events"> = {
      Broadcast: "News",
      News: "News",
      Sports: "Sports",
      Events: "Events",
      Social: "Events",
      Podcast: "Podcast"
    };
    const variantMap: Record<string, "lower-third" | "full-screen" | "scoreboard" | "podcast" | "church" | "countdown"> = {
      "lower-third": "lower-third",
      ticker: "lower-third",
      "breaking-news": "lower-third",
      scoreboard: "scoreboard",
      "title-card": "full-screen",
      "square-post": "full-screen",
      "vertical-story": "full-screen",
      "guest-intro": "podcast"
    };
    const design = {
      id: `brand-${crypto.randomUUID()}`,
      name: `${category} ${variant.replaceAll("-", " ")}`,
      category: categoryMap[category] ?? "Events",
      variant: variantMap[variant] ?? "lower-third",
      eyebrow: category.toUpperCase(),
      title: active.identity.lowerThirdTitle || "Your headline",
      subtitle: active.identity.lowerThirdSubtitle || "Supporting information",
      brandLabel: active.name.slice(0, 26),
      accent: active.identity.accentColor,
      background: active.identity.surfaceColor,
      foreground: active.identity.textColor,
      muted: active.identity.primaryColor,
      showLogo: true,
      showEyebrow: true,
      showSubtitle: true,
      titleScale: 100,
      titleY: 760,
      fontFamily: active.identity.fontFamily
    };
    const template = {
      schemaVersion: 1,
      design,
      brand: {
        accent: active.identity.accentColor,
        background: active.identity.surfaceColor,
        foreground: active.identity.textColor,
        fontFamily: active.identity.fontFamily
      },
      canvas: { width: 1920, height: 1080, ratio: "16:9" },
      layers: ["background", "brand-mark", "eyebrow", "title", "subtitle", "accent"]
    };
    const { data, error } = await createClient()
      .from("brand_graphic_templates")
      .insert({
        owner_id: userId,
        brand_kit_id: active.id,
        name: `${category} ${variant.replaceAll("-", " ")}`,
        category,
        template_data: template
      })
      .select("*")
      .single();
    if (error || !data) {
      setStatusMessage(`Template save failed: ${error?.message ?? "Unknown error"}`);
      return;
    }
    setTemplates((current) => [data as BrandGraphicTemplate, ...current]);
    setStatusMessage(`Created template "${data.name}".`);
  }

  async function deleteTemplate(id: string) {
    const { error } = await createClient()
      .from("brand_graphic_templates")
      .delete()
      .eq("id", id)
      .eq("owner_id", userId);
    if (error) {
      setStatusMessage(`Could not delete template: ${error.message}`);
      return;
    }
    setTemplates((current) => current.filter((t) => t.id !== id));
    setStatusMessage("Template deleted.");
  }

  function openTemplate(item: BrandGraphicTemplate) {
    const design = item.template_data.design;
    if (!design || typeof design !== "object" || typeof (design as Record<string, unknown>).title !== "string") {
      setStatusMessage("This saved template does not contain an editable Graphics Studio design.");
      return;
    }
    try {
      localStorage.setItem("drix_graphic_template_handoff_v1", JSON.stringify(design));
      window.location.href = "/templates/graphics";
    } catch {
      setStatusMessage("Could not hand off template to Graphics Studio.");
    }
  }

  async function toggleFavorite(item: BrandGraphicTemplate) {
    const { error } = await createClient()
      .from("brand_graphic_templates")
      .update({ is_favorite: !item.is_favorite })
      .eq("id", item.id)
      .eq("owner_id", userId);
    if (error) {
      setStatusMessage(error.message);
      return;
    }
    setTemplates((current) => current.map((t) => (t.id === item.id ? { ...t, is_favorite: !item.is_favorite } : t)));
  }

  async function changeStatus(next: BrandStatus) {
    if (!active) return;
    const payload: Record<string, unknown> = { status: next, updated_at: new Date().toISOString() };
    if (next === "approved") {
      payload.reviewed_by = userId;
      payload.reviewed_at = new Date().toISOString();
    }
    const { error } = await createClient()
      .from("brand_kits")
      .update(payload)
      .eq("id", active.id)
      .eq("owner_id", userId);
    if (error) {
      setStatusMessage(`Approval update failed: ${error.message}`);
      return;
    }
    patchKit({ status: next });
    setSavedSnapshots((prev) => ({
      ...prev,
      [active.id]: serializeKit({ ...active, status: next })
    }));
    setStatusMessage(`Moved to ${brandStatusLabel(next)}.`);
  }

  function restoreVersion(version: BrandVersion) {
    if (!active) return;
    patchIdentity(normalizeBrandIdentity(version.snapshot as Partial<BrandIdentity>));
    setStatusMessage(`Loaded v${version.version} into editor. Save changes to commit a new version.`);
  }

  const i = active?.identity ?? DEFAULT_BRAND_IDENTITY;
  const currentContrast = contrastRatio(i.textColor, i.surfaceColor);
  const typeScale = useMemo(
    () => buildTypeScale(i.typography.baseSizePx ?? 16, i.typography.scaleRatio ?? 1.25),
    [i.typography.baseSizePx, i.typography.scaleRatio]
  );
  const linkedCount = logos.filter((l) => l.metadata?.brand_kit_id === active?.id).length;
  const health = useMemo(
    () => (active ? computeBrandHealthScore(active, linkedCount, templates.filter((t) => t.brand_kit_id === active.id).length) : null),
    [active, linkedCount, templates]
  );
  const activeLogo = logos.find((l) => l.id === i.logoVariants[0]?.assetId) ?? logos.find((l) => l.id === selectedLogo) ?? null;
  const wmClass =
    i.watermarkPosition === "top-left"
      ? "top-5 left-5"
      : i.watermarkPosition === "top-right"
        ? "top-5 right-5"
        : i.watermarkPosition === "bottom-left"
          ? "bottom-5 left-5"
          : "bottom-5 right-5";
  const wmScale = (i.watermarkScale ?? 100) / 100;
  const templateCategories = useMemo(
    () => ["All", ...Array.from(new Set(TEMPLATE_PRESETS.map(([c]) => c)))],
    []
  );

  return (
    <div
      data-brand-theme={workspaceTheme}
      className="mx-auto max-w-[1640px] space-y-3 rounded-lg transition-colors"
    >
      <style>{`
        @media print { body { background: white !important; color: #111 !important; } .brand-no-print { display:none !important; } .brand-print { display:block !important; color:#111 !important; } }
        [data-brand-theme="light"] { background: #f4f4f6; padding: 10px; color: #111113; }
        [data-brand-theme="light"] [class*="bg-[rgba(8,8,12,0.68)]"], [data-brand-theme="light"] [class*="bg-[rgba(8,8,12,0.68)]"] { background-color: #ffffff !important; }
        [data-brand-theme="light"] [class*="bg-[rgba(8,8,12,0.68)]"], [data-brand-theme="light"] [class*="bg-[rgba(8,8,12,0.68)]"], [data-brand-theme="light"] [class*="bg-[rgba(18,18,24,0.58)]"] { background-color: #f4f4f5 !important; }
        [data-brand-theme="light"] [class*="border-white/[0.09]"], [data-brand-theme="light"] [class*="border-white/[0.09]"], [data-brand-theme="light"] [class*="border-white/[0.09]"], [data-brand-theme="light"] [class*="border-white/[0.09]"] { border-color: #e4e4e7 !important; }
        [data-brand-theme="light"] [class*="text-[#f5f5f7]"], [data-brand-theme="light"] [class*="text-[#f5f5f7]"] { color: #111113 !important; }
        [data-brand-theme="light"] [class*="text-[#a1a1aa]"], [data-brand-theme="light"] [class*="text-[#a1a1aa]"], [data-brand-theme="light"] [class*="text-[#71717a]"], [data-brand-theme="light"] [class*="text-[#71717a]"] { color: #52525b !important; }
      `}</style>

      {/* Main Workspace Grid */}
      <div className="brand-no-print grid items-start gap-3 xl:grid-cols-[224px_minmax(0,1fr)]">
        {/* Left Navigation & Kit Switcher */}
        <aside className="flex flex-col rounded-[18px] border border-white/[0.08] bg-[#120d0f]/80 p-2.5 backdrop-blur-xl xl:sticky xl:top-[64px]">
          {/* Active Kit Switcher Pill */}
          {active && (
            <div className="flex items-center gap-2.5 rounded-[12px] bg-white/[0.05] p-2.5 shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)]">
              <span
                className="h-[30px] w-[30px] shrink-0 rounded-[8px] border border-white/15"
                style={{ backgroundColor: active.identity.accentColor }}
              />
              <div className="min-w-0">
                <div className="truncate text-[12px] font-semibold text-[#f6f2f3]">{active.name}</div>
                <div className="truncate text-[10.5px] text-[#aea1a5]">
                  {brandStatusLabel(active.status)} · v{active.version}
                </div>
              </div>
            </div>
          )}

          {kits.length > 1 && (
            <div className="mt-2">
              {kits.length > 3 && (
                <div className="relative mb-1.5">
                  <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#71717a]" />
                  <input
                    value={kitSearch}
                    onChange={(e) => setKitSearch(e.target.value)}
                    placeholder="Search kits…"
                    className="h-7 w-full rounded-[8px] border border-white/[0.09] bg-[#0b0809] pl-7 pr-2 text-[11px] text-[#f5f5f7] outline-none focus:border-white/[0.16]"
                  />
                </div>
              )}
              <div className="max-h-[140px] space-y-0.5 overflow-y-auto pr-0.5">
                {visibleKits.map((k) => {
                  const selected = k.id === activeId;
                  const dirty = serializeKit(k) !== (savedSnapshots[k.id] ?? "");
                  return (
                    <div
                      key={k.id}
                      className={`rounded-[8px] transition-colors ${
                        selected ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveId(k.id);
                          setProjectId(k.project_id ?? projects[0]?.id ?? "");
                          setConfirmDeleteId(null);
                        }}
                        className="flex w-full items-center gap-2 px-2 py-1.5 text-left"
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-[3px] border border-white/20"
                          style={{ backgroundColor: k.identity.accentColor }}
                        />
                        <span className="min-w-0 flex-1 truncate text-[11px] text-[#e8dfe2]">{k.name}</span>
                        {dirty && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff3b50]" />}
                      </button>
                      {selected && confirmDeleteId === k.id && (
                        <div className="flex items-center justify-between border-t border-white/[0.08] px-2 py-1 text-[10px]">
                          <span className="text-[#aea1a5]">Delete?</span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-white/[0.10] px-1.5 py-0.5 text-[#aea1a5] hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteKit(k.id)}
                              className="rounded bg-[#d3112e] px-1.5 py-0.5 text-white hover:bg-[#e0203a]"
                            >
                              Confirm
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!kits.length && (
            <p className="px-2 py-4 text-[11px] text-[#aea1a5]">Create your first brand identity to begin.</p>
          )}

          {/* Grouped Navigation Matching DRIX Brand Studio Mockup */}
          <div className="mt-1 space-y-1">
            {SIDEBAR_GROUPS.map((group) => (
              <div key={group.title}>
                <div className="mb-1 mt-3 px-2.5 text-[9.5px] font-medium uppercase tracking-[0.12em] text-[#aea1a5]">
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {group.ids.map((id) => {
                    const entry = SECTIONS.find((s) => s[0] === id);
                    if (!entry) return null;
                    const [, rawLabel, Icon] = entry;
                    const label = id === "artboards" ? "Brand world" : rawLabel;
                    const isActive = section === id;
                    const countBadge =
                      id === "logos"
                        ? logos.length
                        : id === "artboards"
                          ? 15
                          : id === "templates"
                            ? active
                              ? templates.filter((t) => t.brand_kit_id === active.id).length
                              : templates.length
                            : null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSection(id)}
                        className={`flex h-[30px] w-full items-center gap-2.5 rounded-[9px] px-2.5 text-left text-[12px] transition-colors cursor-pointer ${
                          isActive
                            ? "bg-[#3a1a22] font-medium text-white shadow-[inset_3px_0_#ff3b50]"
                            : "text-[#cfc3c7] hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        <Icon className="h-[14px] w-[14px] shrink-0" />
                        <span className="truncate">{label}</span>
                        {countBadge !== null && (
                          <span className="ml-auto font-mono text-[10px] text-[#aea1a5]">{countBadge}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 border-t border-white/[0.08] pt-3">
            <div className="px-2.5 text-[9.5px] font-medium uppercase tracking-[0.12em] text-[#aea1a5]">
              CONNECTED STUDIOS
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1 px-1">
              <Link href="/templates/graphics" className="rounded-[8px] px-2 py-1 text-[11px] text-[#cfc3c7] hover:bg-white/[0.07] hover:text-white">
                Graphics ↗
              </Link>
              <Link href="/live" className="rounded-[8px] px-2 py-1 text-[11px] text-[#cfc3c7] hover:bg-white/[0.07] hover:text-white">
                Live ↗
              </Link>
              <Link href="/podcast" className="rounded-[8px] px-2 py-1 text-[11px] text-[#cfc3c7] hover:bg-white/[0.07] hover:text-white">
                Podcast ↗
              </Link>
              {projectId && (
                <Link href={`/editor/${projectId}`} className="rounded-[8px] px-2 py-1 text-[11px] text-[#cfc3c7] hover:bg-white/[0.07] hover:text-white">
                  Video ↗
                </Link>
              )}
            </div>
          </div>
        </aside>

        {/* Active Panel */}
        <main className="min-w-0 space-y-3">
          {!active ? (
            <div className="rounded-lg border border-dashed border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-14 text-center">
              <Layers3 className="mx-auto h-8 w-8 text-[#71717a]" />
              <h2 className="mt-3 text-base font-semibold text-[#f5f5f7]">Build your first brand identity</h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-[#71717a]">
                Cloud-saved brand kits with WCAG contrast matrices, tonal scales, logo readiness audits, typography scales, version diffs and multi-format token exports.
              </p>
              <button
                type="button"
                onClick={() => void createKit()}
                className="mt-5 rounded bg-[#d11a2a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#d11a2a]"
              >
                Create brand identity
              </button>
            </div>
          ) : (
            <>
              {/* Unified Sticky Active Identity & Action Bar */}
              <div className="sticky top-[52px] z-10 flex flex-wrap items-center justify-between gap-2.5 rounded-[16px] border border-white/[0.08] bg-[#140e10]/85 px-4 py-2.5 backdrop-blur-xl">
                <div className="min-w-[180px] flex-1">
                  <div className="flex items-center gap-2">
                    <input
                      value={active.name}
                      onChange={(e) => patchKit({ name: e.target.value })}
                      className="min-w-0 flex-1 bg-transparent text-[20px] font-bold tracking-[-0.025em] text-[#f6f2f3] outline-none"
                      aria-label="Brand identity name"
                    />
                    {isDirty && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-[7px] border border-[#ff3b50]/45 bg-[#3a1a22] px-2 py-0.5 font-mono text-[9.5px] uppercase text-[#ff7a89]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#ff3b50]" /> Unsaved
                      </span>
                    )}
                  </div>
                  <input
                    value={active.description}
                    onChange={(e) => patchKit({ description: e.target.value })}
                    placeholder="Add a concise production description…"
                    className="mt-0.5 w-full max-w-[380px] bg-transparent text-[11.5px] text-[#aea1a5] outline-none placeholder:text-[#aea1a5]/70"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-[7px] bg-black/55 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#6ee7a0] backdrop-blur-sm">
                    {brandStatusLabel(active.status)} · V{active.version}
                  </span>
                  <select
                    value={active.project_id ?? ""}
                    onChange={(e) => {
                      setProjectId(e.target.value || projects[0]?.id || "");
                      patchKit({ project_id: e.target.value || null });
                    }}
                    className="h-[28px] max-w-[160px] rounded-full bg-white/[0.06] px-3 text-[11.5px] text-[#f6f2f3] outline-none [color-scheme:dark]"
                  >
                    <option value="">Personal library</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={undoIdentity}
                    disabled={undoStack.length === 0}
                    className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-[#cfc3c7] hover:bg-white/[0.09] hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Undo (Ctrl+Z)"
                  >
                    <Undo2 className="h-[15px] w-[15px]" />
                  </button>
                  <button
                    type="button"
                    onClick={redoIdentity}
                    disabled={redoStack.length === 0}
                    className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-[#cfc3c7] hover:bg-white/[0.09] hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Redo (Ctrl+Shift+Z)"
                  >
                    <Redo2 className="h-[15px] w-[15px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceTheme((t) => (t === "dark" ? "light" : "dark"))}
                    className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-[#cfc3c7] hover:bg-white/[0.09] hover:text-white cursor-pointer"
                    title={workspaceTheme === "dark" ? "Switch to light studio mode" : "Switch to dark studio mode"}
                  >
                    {workspaceTheme === "dark" ? <Sun className="h-[15px] w-[15px]" /> : <Moon className="h-[15px] w-[15px]" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void createKit(active)}
                    className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-[#cfc3c7] hover:bg-white/[0.09] hover:text-white cursor-pointer"
                    title="Duplicate identity"
                  >
                    <Copy className="h-[15px] w-[15px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(confirmDeleteId === active.id ? null : active.id)}
                    className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-[#cfc3c7] hover:bg-white/[0.09] hover:text-[#ff453a] cursor-pointer"
                    title="Delete identity"
                  >
                    <Trash2 className="h-[15px] w-[15px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveKit()}
                    disabled={saving}
                    className="inline-flex h-[32px] items-center gap-1.5 rounded-[9px] bg-white/[0.06] px-3 text-[12px] font-medium text-[#f6f2f3] shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.15)] hover:bg-white/[0.12] disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? "Saving…" : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void createKit()}
                    className="inline-flex h-[32px] items-center gap-1.5 rounded-[9px] bg-gradient-to-b from-[#ff3b5c] to-[#c30e2c] px-3.5 text-[12px] font-bold text-white shadow-[0_6px_20px_rgba(224,24,60,0.4)] hover:brightness-110 cursor-pointer"
                  >
                    <Plus className="h-[15px] w-[15px]" /> New
                  </button>
                </div>
              </div>

              {/* OVERVIEW — Exact DRIX Brand Studio Bento Layout */}
              {section === "overview" && (() => {
                const score = health?.score ?? 0;
                const checks = health?.checks ?? [];
                const passedCount = checks.filter((c) => c.pass).length;
                const openChecks = checks.filter((c) => !c.pass);
                const templateCount = templates.filter((t) => t.brand_kit_id === active.id).length;
                const swatchCards: Array<[string, string, string]> = [
                  ["Primary", i.primaryColor, "Foundation tone"],
                  ["Accent", i.accentColor, contrastRatio(i.accentColor, "#FFFFFF") >= 4.5 ? "Safe with white text" : "Use dark or large text"],
                  ["Surface", i.surfaceColor, "Background"],
                  ["Text", i.textColor, "On dark surfaces"]
                ];
                const onColor = (hex: string) =>
                  contrastRatio(hex, "#111111") >= contrastRatio(hex, "#FFFFFF") ? "#111111" : "#FFFFFF";
                const displayWordmark = i.lowerThirdTitle || active.name;
                const displaySub = i.lowerThirdSubtitle || "Executive Production";

                return (
                  <div className="space-y-3.5">
                    {/* Row 1: Hero Brand Card + Readiness Donut Card */}
                    <div className="grid gap-3.5 lg:grid-cols-[minmax(0,1fr)_380px]">
                      <section
                        className="flex min-h-[248px] flex-col justify-between overflow-hidden rounded-[18px] border border-white/[0.08] p-7 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.18),0_18px_44px_rgba(0,0,0,0.5)]"
                        style={{
                          background: `radial-gradient(420px 300px at 100% 0, ${i.accentColor}66, transparent), linear-gradient(135deg, #171214, ${i.surfaceColor || "#0e0e0e"})`
                        }}
                      >
                        <span
                          className="text-[11px] font-semibold uppercase tracking-[0.22em]"
                          style={{ color: i.accentColor }}
                        >
                          {i.typography.heading} · {i.typography.body} · {i.typography.caption}
                        </span>
                        <div className="my-4" style={{ fontFamily: resolveFontStack(i.typography.heading) }}>
                          <div
                            className="break-words text-[44px] font-bold leading-none tracking-[-0.04em] sm:text-[58px]"
                            style={{ color: i.textColor }}
                          >
                            {displayWordmark}
                          </div>
                          <div
                            className="mt-2 text-[17px] font-medium"
                            style={{ color: i.primaryColor, opacity: 0.85, fontFamily: resolveFontStack(i.typography.body) }}
                          >
                            {displaySub}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSection("artboards")}
                            className="inline-flex h-[32px] items-center gap-1.5 rounded-[9px] bg-white/[0.08] px-3.5 text-[12px] font-medium text-white shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.18)] hover:bg-white/[0.15] cursor-pointer"
                          >
                            Open artboards ↗
                          </button>
                          <button
                            type="button"
                            onClick={() => setSection("brand-book")}
                            className="inline-flex h-[32px] items-center gap-1.5 rounded-[9px] bg-white/[0.08] px-3.5 text-[12px] font-medium text-white shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.18)] hover:bg-white/[0.15] cursor-pointer"
                          >
                            Living Brand Book
                          </button>
                        </div>
                      </section>

                      <section className="flex flex-col justify-between gap-3 rounded-[18px] border border-white/[0.08] bg-[#1a1316] p-4 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.18),0_18px_44px_rgba(0,0,0,0.5)]">
                        <div className="flex items-center gap-4">
                          <div
                            role="img"
                            aria-label={`Readiness ${score} percent`}
                            className="flex h-[122px] w-[122px] shrink-0 items-center justify-center rounded-full"
                            style={{
                              background: `conic-gradient(${score === 100 ? "#34d373" : "#ff3b5c"} 0 ${score}%, rgba(255,255,255,0.10) 0)`
                            }}
                          >
                            <div className="flex h-[102px] w-[102px] flex-col items-center justify-center rounded-full bg-[#171013]">
                              <b className="text-[28px] font-bold leading-none tracking-[-0.04em] text-white">{score}%</b>
                              <span className="mt-1 text-[11px] text-[#aea1a5]">
                                {passedCount} of {checks.length}
                              </span>
                            </div>
                          </div>
                          <div>
                            <h3 className="text-[14px] font-semibold text-white">
                              {score === 100 ? "Production ready" : score >= 60 ? "Almost production ready" : "Brand setup in progress"}
                            </h3>
                            <p className="mt-1 text-[11.5px] leading-[1.45] text-[#aea1a5]">
                              {openChecks.length === 0
                                ? `All ${checks.length} checks pass for v${active.version}.`
                                : `${openChecks.length} check${openChecks.length === 1 ? " is" : "s are"} still open for ${brandStatusLabel(active.status).toLowerCase()} · v${active.version}.`}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {openChecks.slice(0, 2).map((chk) => (
                            <div key={chk.label} className="flex items-center gap-2 rounded-[10px] bg-[#2a1a10] px-2.5 py-2 text-[11.5px] text-[#f6f2f3]">
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#ffb02e]" />
                              <span className="min-w-0 flex-1 truncate">{chk.label}</span>
                              <button
                                type="button"
                                onClick={() => setSection(chk.section as Section)}
                                className="h-[26px] rounded-[7px] bg-white/[0.08] px-2.5 text-[11px] font-medium text-white hover:bg-white/[0.16] cursor-pointer"
                              >
                                Fix
                              </button>
                            </div>
                          ))}
                          {openChecks.length === 0 && (
                            <div className="flex items-center gap-2 rounded-[10px] bg-[#102619] px-2.5 py-2.5 text-[11.5px] text-[#86efac]">
                              <Check className="h-3.5 w-3.5 shrink-0" />
                              <span>Everything is verified for broadcast export.</span>
                            </div>
                          )}
                        </div>
                      </section>
                    </div>

                    {/* Row 2: Colour System + Brand in Use | Production Readiness Checklist */}
                    <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_380px]">
                      <div className="min-w-0 space-y-3.5">
                        {/* Colour System (4 Tall Copy Swatches) */}
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-2.5">
                            <h3 className="text-[14px] font-semibold text-white">Colour system</h3>
                            <span className="text-[11.5px] text-[#aea1a5]">
                              Text on surface {currentContrast.toFixed(2)}:1 · {currentContrast >= 7 ? "WCAG AAA" : currentContrast >= 4.5 ? "WCAG AA" : "Needs contrast"}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSection("colours")}
                              className="ml-auto text-[11.5px] text-[#cfc3c7] hover:text-white cursor-pointer"
                            >
                              Colour studio ↗
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                            {swatchCards.map(([name, hex, hint]) => (
                              <button
                                key={name}
                                type="button"
                                onClick={() => copy(hex, `${name} HEX`)}
                                title={`Click to copy ${hex}`}
                                className="flex h-[128px] flex-col justify-end rounded-[14px] border border-white/[0.14] p-3 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
                                style={{ backgroundColor: hex, color: onColor(hex) }}
                              >
                                <b className="text-[13px] font-bold">{name}</b>
                                <span className="font-mono text-[11px] font-semibold opacity-90">{hex.toUpperCase()}</span>
                                <span className="mt-0.5 text-[10px] opacity-80">{hint}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Your Brand in Use — 3 Live Mini-Mockups */}
                        <div className="space-y-2.5 pt-1">
                          <div className="flex items-center gap-2.5">
                            <h3 className="text-[14px] font-semibold text-white">Your brand in use</h3>
                            <span className="rounded-[7px] bg-black/60 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.04em] text-[#ffd27a]">
                              LIVE PREVIEW
                            </span>
                            <button
                              type="button"
                              onClick={() => setSection("broadcast")}
                              className="ml-auto text-[11.5px] text-[#cfc3c7] hover:text-white cursor-pointer"
                            >
                              Broadcast monitor ↗
                            </button>
                          </div>
                          <div className="grid gap-2.5 sm:grid-cols-3">
                            {/* Lower Third Preview */}
                            <figure>
                              <div className="relative h-[148px] overflow-hidden rounded-[14px] border border-white/[0.11] bg-gradient-to-br from-[#3b3336] to-[#121011]">
                                <span
                                  className="absolute bottom-[30px] left-4 max-w-[85%] truncate px-3.5 py-1.5 text-[15px] font-bold"
                                  style={{ backgroundColor: i.accentColor, color: onColor(i.accentColor), fontFamily: resolveFontStack(i.typography.heading) }}
                                >
                                  {displayWordmark}
                                </span>
                                <span
                                  className="absolute bottom-3 left-4 max-w-[80%] truncate px-3.5 py-0.5 text-[10px] font-medium"
                                  style={{ backgroundColor: i.primaryColor, color: onColor(i.primaryColor), fontFamily: resolveFontStack(i.typography.body) }}
                                >
                                  {displaySub}
                                </span>
                              </div>
                              <figcaption className="mt-1.5 text-[11.5px] text-[#aea1a5]">Broadcast lower third</figcaption>
                            </figure>

                            {/* Social Post Preview */}
                            <figure>
                              <div
                                className="relative h-[148px] overflow-hidden rounded-[14px] border border-white/[0.11]"
                                style={{ backgroundColor: i.surfaceColor }}
                              >
                                <span
                                  className="absolute -right-[30px] -top-[30px] h-[126px] w-[126px] rounded-full"
                                  style={{ backgroundColor: i.accentColor }}
                                />
                                <span
                                  className="absolute bottom-4 left-4 text-[26px] font-bold leading-none"
                                  style={{ color: i.textColor, fontFamily: resolveFontStack(i.typography.heading) }}
                                >
                                  Now in<br />production.
                                </span>
                              </div>
                              <figcaption className="mt-1.5 text-[11.5px] text-[#aea1a5]">Social post</figcaption>
                            </figure>

                            {/* Business Card Preview */}
                            <figure>
                              <div
                                className="relative h-[148px] overflow-hidden rounded-[14px] border border-white/[0.11]"
                                style={{ backgroundColor: i.surfaceColor }}
                              >
                                <div
                                  className="absolute left-1/2 top-1/2 w-[184px] -translate-x-1/2 -translate-y-1/2 -rotate-[5deg] rounded-[8px] border-l-[8px] p-4 shadow-[0_14px_30px_rgba(0,0,0,0.65)]"
                                  style={{ backgroundColor: i.primaryColor, borderLeftColor: i.accentColor, color: onColor(i.primaryColor), fontFamily: resolveFontStack(i.typography.heading) }}
                                >
                                  <div className="truncate text-[14px] font-bold">{displayWordmark}</div>
                                  <div className="mt-1 truncate text-[10px] opacity-80" style={{ fontFamily: resolveFontStack(i.typography.body) }}>
                                    {displaySub}
                                  </div>
                                </div>
                              </div>
                              <figcaption className="mt-1.5 text-[11.5px] text-[#aea1a5]">Business card</figcaption>
                            </figure>
                          </div>
                        </div>
                      </div>

                      {/* Right Production Readiness Checklist + Stat Chips */}
                      <section className="rounded-[18px] border border-white/[0.08] bg-[#1a1316] px-4 py-4 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.18),0_18px_44px_rgba(0,0,0,0.5)]">
                        <div className="flex items-center justify-between pb-1">
                          <h3 className="text-[14px] font-semibold text-white">Production readiness</h3>
                          <span className="font-mono text-[11px] text-[#aea1a5]">{score}%</span>
                        </div>
                        <ul className="divide-y divide-white/[0.05]">
                          {checks.map((chk) => (
                            <li key={chk.label} className="flex h-[36px] items-center gap-2.5 text-[12px]">
                              {chk.pass ? (
                                <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#14532d] text-[#86efac]">
                                  <Check className="h-[11px] w-[11px]" />
                                </span>
                              ) : (
                                <span className="h-[18px] w-[18px] shrink-0 rounded-full border-[1.5px] border-[#ffb02e]" />
                              )}
                              <span className={`min-w-0 flex-1 truncate ${chk.pass ? "text-[#f6f2f3]" : "text-[#e5dcdf]"}`}>
                                {chk.label}
                              </span>
                              {!chk.pass && (
                                <button
                                  type="button"
                                  onClick={() => setSection(chk.section as Section)}
                                  className="shrink-0 text-[11px] font-medium text-[#cfc3c7] hover:text-white cursor-pointer"
                                >
                                  Fix ↗
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-3.5 grid grid-cols-3 gap-2">
                          <div className="rounded-[12px] bg-white/[0.04] p-2.5">
                            <span className="text-[10.5px] text-[#aea1a5]">Assets</span>
                            <div className="mt-0.5 text-[20px] font-bold leading-tight text-white">{logos.length}</div>
                          </div>
                          <div className="rounded-[12px] bg-white/[0.04] p-2.5">
                            <span className="text-[10.5px] text-[#aea1a5]">Templates</span>
                            <div className="mt-0.5 text-[20px] font-bold leading-tight text-white">{templateCount}</div>
                          </div>
                          <div className="rounded-[12px] bg-white/[0.04] p-2.5">
                            <span className="text-[10.5px] text-[#aea1a5]">Contrast</span>
                            <div className="mt-0.5 text-[20px] font-bold leading-tight text-white">{currentContrast.toFixed(1)}:1</div>
                          </div>
                        </div>
                      </section>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#aea1a5]">
                      <span>{statusMessage || "Ready."}</span>
                      <span>Ctrl+S to save · Cloud persistence · Private storage</span>
                    </div>
                  </div>
                );
              })()}

              {/* BRAND GUARDIAN */}
              {section === "guardian" && (
                <BrandGuardianPanel kit={active} onStatus={setStatusMessage} />
              )}

              {/* LIVING BRAND BOOK */}
              {section === "brand-book" && (
                <BrandBookPanel kit={active} assets={logos} onStatus={setStatusMessage} />
              )}

              {/* GRADIENTS, POSITIONING & VOICE */}
              {section === "strategy" && (
                <BrandIntelligencePanel
                  identity={i}
                  onPatchIdentity={patchIdentity}
                  onCopy={copy}
                  copyState={copyState}
                />
              )}

              {/* ARTBOARDS & MOCKUPS */}
              {section === "artboards" && (
                <BrandArtboardStudio
                  kit={active}
                  activeLogo={activeLogo}
                  onStatus={setStatusMessage}
                />
              )}

              {/* IDENTITY BUILDER */}
              {section === "identity" && (
                <div className="grid gap-3 lg:grid-cols-2">
                  <section className="space-y-3 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                    <h3 className="text-xs font-semibold text-[#f5f5f7]">Core Roles & Mark Specs</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {([
                        ["primaryColor", "Primary"],
                        ["accentColor", "Accent"],
                        ["surfaceColor", "Surface"],
                        ["textColor", "Text"]
                      ] as const).map(([field, label]) => (
                        <label key={field} className="block text-[10px] text-[#a1a1aa]">
                          {label}
                          <div className="mt-1 flex items-center gap-2 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 py-1.5">
                            <input
                              type="color"
                              value={i[field]}
                              onChange={(e) => patchIdentity({ [field]: e.target.value.toUpperCase() })}
                              className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                            />
                            <span className="font-mono text-[11px] text-[#f5f5f7]">{i[field]}</span>
                          </div>
                        </label>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3 border-t border-white/[0.09] pt-3">
                      <label className="text-[10px] text-[#a1a1aa]">
                        Clear-space ratio (× logo height)
                        <input
                          type="number"
                          min="0.25"
                          max="3"
                          step="0.25"
                          value={i.clearSpaceRatio ?? 1}
                          onChange={(e) => patchIdentity({ clearSpaceRatio: Number(e.target.value) })}
                          className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-xs text-[#f5f5f7] outline-none"
                        />
                      </label>
                      <label className="text-[10px] text-[#a1a1aa]">
                        Minimum logo width (px)
                        <input
                          type="number"
                          min="24"
                          max="600"
                          step="4"
                          value={i.minLogoWidthPx ?? 120}
                          onChange={(e) => patchIdentity({ minLogoWidthPx: Number(e.target.value) })}
                          className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-xs text-[#f5f5f7] outline-none"
                        />
                      </label>
                    </div>

                    <div className="space-y-2 border-t border-white/[0.09] pt-3">
                      <div className="text-[10px] font-medium text-[#f5f5f7]">Brand Voice</div>
                      <label className="block text-[10px] text-[#a1a1aa]">
                        Tone
                        <input
                          value={i.voice.tone}
                          onChange={(e) => patchIdentity({ voice: { ...i.voice, tone: e.target.value } })}
                          className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-[#f5f5f7] outline-none"
                        />
                      </label>
                      <label className="block text-[10px] text-[#a1a1aa]">
                        Keywords
                        <textarea
                          value={i.voice.keywords}
                          onChange={(e) => patchIdentity({ voice: { ...i.voice, keywords: e.target.value } })}
                          className="mt-1 min-h-16 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2 text-xs text-[#f5f5f7] outline-none"
                        />
                      </label>
                      <label className="block text-[10px] text-[#a1a1aa]">
                        Avoid
                        <textarea
                          value={i.voice.avoid}
                          onChange={(e) => patchIdentity({ voice: { ...i.voice, avoid: e.target.value } })}
                          className="mt-1 min-h-14 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2 text-xs text-[#f5f5f7] outline-none"
                        />
                      </label>
                    </div>
                  </section>

                  <section className="space-y-2.5 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                    <h3 className="text-xs font-semibold text-[#f5f5f7]">Logo Variant Slots</h3>
                    {i.logoVariants.map((v, idx) => (
                      <div key={`${idx}-${v.name}`} className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5 space-y-2">
                        <div className="grid grid-cols-[110px_1fr] gap-2">
                          <input
                            value={v.name}
                            onChange={(e) =>
                              patchIdentity({
                                logoVariants: i.logoVariants.map((x, j) => (j === idx ? { ...x, name: e.target.value } : x))
                              })
                            }
                            className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 py-1.5 text-[11px] font-medium text-[#f5f5f7] outline-none"
                          />
                          <input
                            value={v.usage}
                            onChange={(e) =>
                              patchIdentity({
                                logoVariants: i.logoVariants.map((x, j) => (j === idx ? { ...x, usage: e.target.value } : x))
                              })
                            }
                            className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 py-1.5 text-[11px] text-[#f5f5f7] outline-none"
                          />
                        </div>
                        <select
                          value={v.assetId ?? ""}
                          onChange={(e) =>
                            patchIdentity({
                              logoVariants: i.logoVariants.map((x, j) =>
                                j === idx ? { ...x, assetId: e.target.value || undefined } : x
                              )
                            })
                          }
                          className="h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#f5f5f7] outline-none"
                        >
                          <option value="">No asset linked</option>
                          {logos.map((asset) => (
                            <option key={asset.id} value={asset.id}>
                              {asset.original_filename}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </section>
                </div>
              )}

              {/* LOGO VAULT */}
              {section === "logos" && (
                <BrandLogoVault
                  logos={logos}
                  selectedLogoId={selectedLogo}
                  onSelectLogo={setSelectedLogo}
                  logoVariants={i.logoVariants}
                  onBindVariant={(idx, assetId) => {
                    patchIdentity({
                      logoVariants: i.logoVariants.map((v, j) => (j === idx ? { ...v, assetId } : v))
                    });
                    setStatusMessage(`Bound asset to ${i.logoVariants[idx]?.name ?? "variant"} logo slot.`);
                  }}
                  onUploadFile={uploadLogo}
                  uploading={uploading}
                  hasProject={Boolean(projectId)}
                  onUpdateAssetRole={updateAssetRole}
                  onApplyExtractedPalette={applyExtractedPalette}
                  onCopy={copy}
                  copyState={copyState}
                />
              )}

              {/* COLOUR STUDIO */}
              {section === "colours" && (
                <BrandColorLab
                  palette={i.palette}
                  textColor={i.textColor}
                  surfaceColor={i.surfaceColor}
                  onChangePalette={(palette) => patchIdentity({ palette })}
                  onCopy={copy}
                  copyState={copyState}
                />
              )}

              {/* PATTERNS & GRIDS */}
              {section === "patterns" && (
                <BrandPatternStudio
                  kit={active}
                  onCopy={copy}
                  copyState={copyState}
                />
              )}

              {/* TYPOGRAPHY LAB */}
              {section === "type" && (
                <div className="space-y-3">
                  {/* Curated Adobe-grade font pairings */}
                  <section className="rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-[#f5f5f7]">Curated Studio Font Pairings</h3>
                        <p className="mt-0.5 text-[11px] text-[#71717a]">
                          One click loads real editorial, luxury, broadcast & display typefaces from the 112-font studio library.
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                      {CURATED_FONT_PAIRINGS.map((pair) => {
                        const selected =
                          i.typography.heading.toLowerCase() === pair.heading.toLowerCase() &&
                          i.typography.body.toLowerCase() === pair.body.toLowerCase();
                        return (
                          <button
                            key={pair.id}
                            type="button"
                            onClick={() => {
                              ensureDRIXFontLoaded(pair.heading);
                              ensureDRIXFontLoaded(pair.body);
                              ensureDRIXFontLoaded(pair.caption);
                              patchIdentity({
                                fontFamily: `'${pair.heading}', Inter, sans-serif`,
                                typography: {
                                  ...i.typography,
                                  heading: pair.heading,
                                  body: pair.body,
                                  caption: pair.caption,
                                  weights: pair.weights
                                }
                              });
                              setStatusMessage(`Applied "${pair.name}" pairing (${pair.heading} + ${pair.body}).`);
                            }}
                            className={`rounded border p-3 text-left transition-colors ${
                              selected
                                ? "border-white/[0.13] bg-[rgba(18,18,24,0.58)]"
                                : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] hover:border-white/[0.09]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[#f5f5f7]">{pair.name}</span>
                              <span className="font-mono text-[9px] text-[#71717a]">{pair.style}</span>
                            </div>
                            <div
                              className="mt-2 truncate text-xl font-bold text-[#f5f5f7]"
                              style={{ fontFamily: `'${pair.heading}', Inter, sans-serif` }}
                            >
                              {pair.sampleHeadline}
                            </div>
                            <div className="mt-1 font-mono text-[9px] text-[#71717a]">
                              {pair.heading} · {pair.body} · {pair.caption}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <div className="grid gap-3 lg:grid-cols-[320px_minmax(0,1fr)]">
                    <section className="space-y-3 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                      <h3 className="text-xs font-semibold text-[#f5f5f7]">Type System & Scale (112 Fonts)</h3>
                      {(["heading", "body", "caption"] as const).map((role) => (
                        <div key={role} className="space-y-1">
                          <span className="block text-[10px] capitalize text-[#a1a1aa]">{role} typeface</span>
                          <DrixFontPicker
                            value={i.typography[role]}
                            onChange={(stack) => {
                              const cleanName = stack.split(",")[0].trim().replace(/^['"]|['"]$/g, "");
                              ensureDRIXFontLoaded(stack);
                              patchIdentity({
                                typography: { ...i.typography, [role]: cleanName },
                                ...(role === "heading" ? { fontFamily: stack } : {})
                              });
                            }}
                          />
                        </div>
                      ))}
                      <label className="block text-[10px] text-[#a1a1aa]">
                        Approved weights
                        <input
                          value={i.typography.weights}
                          onChange={(e) => patchIdentity({ typography: { ...i.typography, weights: e.target.value } })}
                          className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-[11px] text-[#f5f5f7] outline-none"
                        />
                      </label>
                      <label className="block text-[10px] text-[#a1a1aa]">
                        Modular scale ratio
                        <select
                          value={i.typography.scaleRatio ?? 1.25}
                          onChange={(e) =>
                            patchIdentity({ typography: { ...i.typography, scaleRatio: Number(e.target.value) } })
                          }
                          className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 font-mono text-[11px] text-[#f5f5f7] outline-none"
                        >
                          {TYPE_SCALE_RATIOS.map((r) => (
                            <option key={r.ratio} value={r.ratio}>
                              {r.ratio} — {r.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block text-[10px] text-[#a1a1aa]">
                        Base size · {i.typography.baseSizePx ?? 16} px
                        <input
                          type="range"
                          min="12"
                          max="24"
                          step="1"
                          value={i.typography.baseSizePx ?? 16}
                          onChange={(e) =>
                            patchIdentity({ typography: { ...i.typography, baseSizePx: Number(e.target.value) } })
                          }
                          className="mt-2 w-full accent-[#d11a2a]"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const css = typeScale
                            .map((s) => `--text-${s.role}: ${s.rem}rem; /* ${s.px}px / lh ${s.lineHeight} */`)
                            .join("\n");
                          copy(css, "CSS type scale");
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-white/[0.09] bg-[rgba(18,18,24,0.58)] py-1.5 text-[11px] text-[#f5f5f7] hover:border-white/[0.13]"
                      >
                        {copyState.includes("--text-display:") ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        Copy CSS type tokens
                      </button>
                    </section>

                    <section className="rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#71717a]">
                        Live Responsive Type Ladder
                      </div>
                      <div className="mt-3 divide-y divide-white/[0.08]">
                        {typeScale.map((step) => {
                          const fontStack =
                            step.role === "caption" || step.role === "micro"
                              ? resolveFontStack(i.typography.caption)
                              : step.role === "body"
                                ? resolveFontStack(i.typography.body)
                                : resolveFontStack(i.typography.heading);
                          return (
                            <div key={step.role} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-4">
                              <div className="w-36 shrink-0 font-mono text-[10px] text-[#71717a]">
                                <div className="font-semibold text-[#f5f5f7]">{step.label}</div>
                                <div>{step.px}px · {step.rem}rem</div>
                                <div>lh {step.lineHeight} · w{step.weight}</div>
                              </div>
                              <div
                                className="min-w-0 flex-1 truncate text-[#f5f5f7]"
                                style={{
                                  fontFamily: fontStack,
                                  fontSize: `${Math.min(step.px, 44)}px`,
                                  lineHeight: step.lineHeight,
                                  letterSpacing: `${step.letterSpacingEm}em`,
                                  fontWeight: step.weight
                                }}
                              >
                                {step.sample}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  </div>
                </div>
              )}

              {/* BROADCAST MONITOR */}
              {section === "broadcast" && (
                <section className="space-y-4 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-[#f5f5f7]">Broadcast Identity & Safe-Zone Monitor</h3>
                      <p className="mt-0.5 text-[11px] text-[#71717a]">
                        Verify contrast, corner-bug weight and lower-third clearance before going live.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(["16:9", "9:16"] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setPreviewRatio(r)}
                          className={`rounded border px-2 py-1 font-mono text-[10px] ${
                            previewRatio === r
                              ? "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                              : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setShowSafeZones((v) => !v)}
                        className={`rounded border px-2 py-1 font-mono text-[10px] ${
                          showSafeZones
                            ? "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                            : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                        }`}
                      >
                        Safe zones
                      </button>
                      {(["dark", "alpha", "light", "key"] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setPreviewBg(v)}
                          className={`rounded border px-2 py-1 font-mono text-[10px] uppercase ${
                            previewBg === v
                              ? "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                              : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa]"
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-center rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3">
                    <div
                      className={`relative overflow-hidden rounded border border-white/[0.09] ${
                        previewRatio === "9:16" ? "aspect-[9/16] w-full max-w-[320px]" : "aspect-video w-full"
                      }`}
                      style={{
                        background:
                          previewBg === "light"
                            ? "#e5e7eb"
                            : previewBg === "key"
                              ? "#00b140"
                              : previewBg === "alpha"
                                ? "repeating-conic-gradient(#737373 0% 25%,#a3a3a3 0% 50%) 50% / 24px 24px"
                                : "#09090b"
                      }}
                    >
                      {showSafeZones && (
                        <>
                          <div className="pointer-events-none absolute inset-[5%] border border-dashed border-white/25" />
                          <div className="pointer-events-none absolute inset-[10%] border border-dashed border-white/15" />
                          <span className="pointer-events-none absolute left-[5.5%] top-[5.5%] font-mono text-[8px] uppercase text-white/40">
                            Action 5%
                          </span>
                        </>
                      )}

                      <div
                        className={`absolute ${wmClass} flex max-h-14 max-w-[150px] origin-center items-center justify-center rounded px-3 py-1.5 text-xs font-bold`}
                        style={{
                          backgroundColor: i.surfaceColor,
                          color: i.textColor,
                          opacity: i.watermarkOpacity / 100,
                          transform: `scale(${wmScale})`
                        }}
                      >
                        {activeLogo?.signedUrl ? (
                          <img
                            src={activeLogo.signedUrl}
                            alt={activeLogo.original_filename}
                            className="max-h-10 max-w-[120px] object-contain"
                          />
                        ) : (
                          "BRAND MARK"
                        )}
                      </div>

                      <div
                        className={`absolute bottom-[10%] left-[6%] flex overflow-hidden shadow-xl ${
                          i.lowerThirdStyle === "pill" ? "rounded-full" : i.lowerThirdStyle === "minimal" ? "border-b-2" : "rounded"
                        }`}
                        style={{
                          backgroundColor: i.lowerThirdStyle === "minimal" ? "transparent" : i.surfaceColor,
                          borderColor: i.accentColor,
                          fontFamily: resolveFontStack(i.typography.heading)
                        }}
                      >
                        {(i.lowerThirdStyle ?? "bar") === "bar" && (
                          <div className="w-1.5" style={{ backgroundColor: i.accentColor }} />
                        )}
                        <div className={i.lowerThirdStyle === "pill" ? "px-5 py-2.5" : "px-4 py-2.5"}>
                          <div className="text-sm font-bold leading-tight" style={{ color: i.textColor }}>
                            {i.lowerThirdTitle}
                          </div>
                          <div className="mt-0.5 text-[10px]" style={{ color: i.primaryColor }}>
                            {i.lowerThirdSubtitle}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="text-[10px] text-[#a1a1aa]">
                      Lower-third title
                      <input
                        value={i.lowerThirdTitle}
                        onChange={(e) => patchIdentity({ lowerThirdTitle: e.target.value })}
                        className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-[#f5f5f7] outline-none"
                      />
                    </label>
                    <label className="text-[10px] text-[#a1a1aa]">
                      Subtitle
                      <input
                        value={i.lowerThirdSubtitle}
                        onChange={(e) => patchIdentity({ lowerThirdSubtitle: e.target.value })}
                        className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-[#f5f5f7] outline-none"
                      />
                    </label>
                    <label className="text-[10px] text-[#a1a1aa]">
                      Lower-third style
                      <select
                        value={i.lowerThirdStyle ?? "bar"}
                        onChange={(e) => patchIdentity({ lowerThirdStyle: e.target.value as "bar" | "pill" | "minimal" })}
                        className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-[#f5f5f7] outline-none"
                      >
                        <option value="bar">Broadcast Bar</option>
                        <option value="pill">Pill Overlay</option>
                        <option value="minimal">Minimal Underline</option>
                      </select>
                    </label>
                    <label className="text-[10px] text-[#a1a1aa]">
                      Watermark position
                      <select
                        value={i.watermarkPosition}
                        onChange={(e) => patchIdentity({ watermarkPosition: e.target.value as BrandIdentity["watermarkPosition"] })}
                        className="mt-1 h-8 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-xs text-[#f5f5f7] outline-none"
                      >
                        {["top-left", "top-right", "bottom-left", "bottom-right"].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-[10px] text-[#a1a1aa]">
                      Watermark opacity · {i.watermarkOpacity}%
                      <input
                        type="range"
                        min="10"
                        max="100"
                        value={i.watermarkOpacity}
                        onChange={(e) => patchIdentity({ watermarkOpacity: Number(e.target.value) })}
                        className="mt-2.5 w-full accent-[#d11a2a]"
                      />
                    </label>
                    <label className="text-[10px] text-[#a1a1aa]">
                      Watermark scale · {i.watermarkScale ?? 100}%
                      <input
                        type="range"
                        min="50"
                        max="160"
                        value={i.watermarkScale ?? 100}
                        onChange={(e) => patchIdentity({ watermarkScale: Number(e.target.value) })}
                        className="mt-2.5 w-full accent-[#d11a2a]"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.09] pt-3">
                    <button
                      type="button"
                      onClick={() => syncBridge()}
                      className="rounded border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-3 py-1.5 text-[11px] font-medium text-[#f5f5f7] hover:border-white/[0.13]"
                    >
                      Push tokens to Live & Graphics Studios
                    </button>
                    <Link href="/live" className="text-[11px] text-[#a1a1aa] hover:text-[#f5f5f7]">
                      Open Live Studio ↗
                    </Link>
                  </div>
                </section>
              )}

              {/* TEMPLATES VAULT */}
              {section === "templates" && (
                <div className="space-y-3 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-[#f5f5f7]">Brand-Linked Template Vault</h3>
                      <p className="mt-0.5 text-[11px] text-[#71717a]">
                        Spawn editable graphics inheriting your live tokens and hand them off straight into Graphics Designer.
                      </p>
                    </div>
                    <Link href="/templates/graphics" className="text-[11px] text-[#a1a1aa] hover:text-[#f5f5f7]">
                      Open Designer ↗
                    </Link>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
                    {TEMPLATE_PRESETS.map(([cat, variant]) => (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => void createTemplate(cat, variant)}
                        className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3 text-left transition-colors hover:border-white/[0.13]"
                      >
                        <div
                          className="mb-2.5 flex h-16 items-center justify-center rounded border border-white/10"
                          style={{ backgroundColor: i.surfaceColor, color: i.textColor, fontFamily: resolveFontStack(i.typography.heading) }}
                        >
                          <div className="text-center">
                            <div className="font-mono text-[8px] tracking-widest" style={{ color: i.accentColor }}>
                              {cat.toUpperCase()}
                            </div>
                            <div className="mt-0.5 text-xs font-bold">{variant.replaceAll("-", " ").toUpperCase()}</div>
                          </div>
                        </div>
                        <div className="text-[11px] font-semibold capitalize text-[#f5f5f7]">{variant.replaceAll("-", " ")}</div>
                        <div className="font-mono text-[9px] text-[#71717a]">+ Create linked record</div>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.09] pt-3">
                    <div className="flex flex-wrap gap-1">
                      {templateCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setTemplateCategory(cat)}
                          className={`rounded border px-2 py-1 text-[10px] ${
                            templateCategory === cat
                              ? "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                              : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#71717a]"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                    <input
                      value={templateSearch}
                      onChange={(e) => setTemplateSearch(e.target.value)}
                      placeholder="Filter saved…"
                      className="h-7 w-40 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2 text-[11px] text-[#f5f5f7] outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    {activeTemplates.map((t) => (
                      <div
                        key={t.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3 py-2"
                      >
                        <div>
                          <div className="text-[11px] font-medium text-[#f5f5f7]">{t.name}</div>
                          <div className="font-mono text-[9px] text-[#71717a]">{t.category} · drix-template/v1</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openTemplate(t)}
                            className="rounded border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-2.5 py-1 text-[10px] text-[#f5f5f7] hover:border-white/[0.13]"
                          >
                            Open in Designer ↗
                          </button>
                          <button
                            type="button"
                            onClick={() => void toggleFavorite(t)}
                            className="rounded border border-white/[0.09] p-1.5 text-[#a1a1aa] hover:text-[#f5f5f7]"
                            title={t.is_favorite ? "Remove favorite" : "Favorite"}
                          >
                            <Star className={`h-3 w-3 ${t.is_favorite ? "fill-[#f4f4f4] text-[#f5f5f7]" : ""}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteTemplate(t.id)}
                            className="rounded border border-white/[0.09] p-1.5 text-[#71717a] hover:text-[#ff453a]"
                            title="Delete template"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {activeTemplates.length === 0 && (
                      <div className="rounded border border-dashed border-white/[0.09] py-6 text-center text-[11px] text-[#71717a]">
                        No saved templates match this filter yet.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* GUIDELINES */}
              {section === "guidelines" && (
                <div className="space-y-3 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                  <h3 className="text-xs font-semibold text-[#f5f5f7]">Brand Guidelines & Visual Direction</h3>
                  <label className="block text-[10px] text-[#a1a1aa]">
                    Logo & layout rules
                    <textarea
                      value={i.guidelines}
                      onChange={(e) => patchIdentity({ guidelines: e.target.value })}
                      className="mt-1 min-h-32 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3 text-xs leading-relaxed text-[#f5f5f7] outline-none focus:border-white/[0.13]"
                    />
                  </label>
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="block text-[10px] text-[#a1a1aa]">
                      Imagery direction
                      <textarea
                        value={i.imagery.direction}
                        onChange={(e) => patchIdentity({ imagery: { ...i.imagery, direction: e.target.value } })}
                        className="mt-1 min-h-24 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3 text-xs text-[#f5f5f7] outline-none focus:border-white/[0.13]"
                      />
                    </label>
                    <label className="block text-[10px] text-[#a1a1aa]">
                      Image treatment
                      <textarea
                        value={i.imagery.treatment}
                        onChange={(e) => patchIdentity({ imagery: { ...i.imagery, treatment: e.target.value } })}
                        className="mt-1 min-h-24 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3 text-xs text-[#f5f5f7] outline-none focus:border-white/[0.13]"
                      />
                    </label>
                  </div>
                  <label className="block text-[10px] text-[#a1a1aa]">
                    Patterns & graphic motifs
                    <textarea
                      value={i.patterns}
                      onChange={(e) => patchIdentity({ patterns: e.target.value })}
                      className="mt-1 min-h-20 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-3 text-xs text-[#f5f5f7] outline-none focus:border-white/[0.13]"
                    />
                  </label>
                </div>
              )}

              {/* GOVERNANCE & VERSION DIFF VIEWER */}
              {section === "governance" && (
                <div className="grid gap-3 lg:grid-cols-[360px_minmax(0,1fr)]">
                  <section className="space-y-3 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                    <h3 className="text-xs font-semibold text-[#f5f5f7]">Approval Workflow</h3>
                    <p className="text-[11px] text-[#71717a]">
                      Owner-controlled status transitions for production readiness.
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(["draft", "in_review", "approved", "archived"] as BrandStatus[]).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => void changeStatus(s)}
                          className={`rounded border px-3 py-2 text-[11px] font-medium ${
                            active.status === s
                              ? "border-white/[0.13] bg-[rgba(18,18,24,0.58)] text-[#f5f5f7]"
                              : "border-white/[0.09] bg-[rgba(8,8,12,0.68)] text-[#a1a1aa] hover:text-[#f5f5f7]"
                          }`}
                        >
                          {brandStatusLabel(s)}
                        </button>
                      ))}
                    </div>
                    <label className="block text-[10px] text-[#a1a1aa]">
                      Review note
                      <textarea
                        value={active.review_note}
                        onChange={(e) => patchKit({ review_note: e.target.value })}
                        placeholder="Record sign-off notes or revision guidance…"
                        className="mt-1 min-h-20 w-full rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-2.5 text-xs text-[#f5f5f7] outline-none"
                      />
                    </label>
                    <div className="font-mono text-[10px] text-[#71717a]">
                      State: {brandStatusLabel(active.status)} · Revision v{active.version}
                    </div>
                  </section>

                  <section className="space-y-2.5 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5f5f7]">
                        <History className="h-3.5 w-3.5" /> Version History & Snapshot Diff
                      </h3>
                      <span className="font-mono text-[10px] text-[#71717a]">{activeVersions.length} snapshots</span>
                    </div>

                    {activeVersions.map((v) => {
                      const expanded = expandedVersionId === v.id;
                      const diffs = diffBrandSnapshots(v.snapshot, active.identity);
                      return (
                        <div key={v.id} className="rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)]">
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                            <button
                              type="button"
                              onClick={() => setExpandedVersionId(expanded ? null : v.id)}
                              className="flex items-center gap-2 text-left"
                            >
                              {expanded ? (
                                <ChevronDown className="h-3.5 w-3.5 text-[#71717a]" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 text-[#71717a]" />
                              )}
                              <div>
                                <div className="text-[11px] font-medium text-[#f5f5f7]">
                                  Version {v.version}{" "}
                                  <span className="ml-1 font-mono text-[9px] text-[#71717a]">
                                    {diffs.length === 0 ? "identical" : `${diffs.length} diff(s) vs editor`}
                                  </span>
                                </div>
                                <div className="font-mono text-[9px] text-[#71717a]">
                                  {new Date(v.created_at).toLocaleString()}
                                </div>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => restoreVersion(v)}
                              className="rounded border border-white/[0.09] bg-[rgba(18,18,24,0.58)] px-2.5 py-1 text-[10px] text-[#f5f5f7] hover:border-white/[0.13]"
                            >
                              Restore to editor
                            </button>
                          </div>

                          {expanded && (
                            <div className="border-t border-white/[0.09] p-3">
                              {diffs.length === 0 ? (
                                <div className="text-[11px] text-[#71717a]">
                                  This snapshot matches your current editor state.
                                </div>
                              ) : (
                                <div className="space-y-1.5">
                                  {diffs.map((d, dIdx) => (
                                    <div
                                      key={`${d.category}-${d.field}-${dIdx}`}
                                      className="grid grid-cols-[90px_1fr] items-center gap-2 rounded border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-2.5 py-1.5 text-[10px]"
                                    >
                                      <span className="font-mono uppercase text-[#71717a]">{d.category}</span>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-medium text-[#f5f5f7]">{d.field}:</span>
                                        <span className="inline-flex items-center gap-1 font-mono text-[#71717a] line-through">
                                          {d.isColor && /^#[0-9a-f]{6}$/i.test(d.before) && (
                                            <span className="h-2.5 w-2.5 rounded-sm border border-white/20" style={{ backgroundColor: d.before }} />
                                          )}
                                          {d.before || "—"}
                                        </span>
                                        <span className="text-[#71717a]">→</span>
                                        <span className="inline-flex items-center gap-1 font-mono text-[#f5f5f7]">
                                          {d.isColor && /^#[0-9a-f]{6}$/i.test(d.after) && (
                                            <span className="h-2.5 w-2.5 rounded-sm border border-white/20" style={{ backgroundColor: d.after }} />
                                          )}
                                          {d.after || "—"}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {activeVersions.length === 0 && (
                      <div className="rounded border border-dashed border-white/[0.09] py-8 text-center text-[11px] text-[#71717a]">
                        Save changes to generate your first version snapshot for diffing and rollback.
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* EXPORT CENTRE */}
              {section === "export" && (
                <BrandExportCenter
                  kit={active}
                  assets={logos}
                  onCopy={copy}
                  copyState={copyState}
                  onSyncBridge={() => syncBridge()}
                />
              )}
            </>
          )}

          {/* Footer Status Line */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.09] bg-[rgba(8,8,12,0.68)] px-3.5 py-2">
            <span className="text-[11px] text-[#a1a1aa]">{statusMessage}</span>
            <span className="font-mono text-[9px] text-[#71717a]">
              Ctrl+S to save · Cloud persistence · Private storage
            </span>
          </div>
        </main>
      </div>

      {/* Print-ready fallback specification */}
      {active && (
        <section className="brand-print hidden bg-white p-8 text-black">
          <h1 className="text-3xl font-bold">{active.name} — Brand Specification</h1>
          <p className="mt-2 text-sm text-neutral-700">{active.description}</p>
          <h2 className="mt-8 border-b border-neutral-300 pb-1 text-lg font-semibold">Colour System</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {i.palette.map((c, idx) => (
              <div key={`${idx}-${c.name}`}>
                <div className="h-14 w-24 rounded border border-neutral-300" style={{ backgroundColor: c.hex }} />
                <p className="mt-1 text-xs font-medium">{c.name}</p>
                <p className="font-mono text-[10px] text-neutral-600">{c.hex}</p>
              </div>
            ))}
          </div>
          <h2 className="mt-8 border-b border-neutral-300 pb-1 text-lg font-semibold">Typography</h2>
          <p className="mt-2 text-sm">
            Heading: {i.typography.heading} · Body: {i.typography.body} · Caption: {i.typography.caption} · Weights:{" "}
            {i.typography.weights}
          </p>
          <h2 className="mt-8 border-b border-neutral-300 pb-1 text-lg font-semibold">Guidelines</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm">{i.guidelines}</p>
          <p className="mt-8 font-mono text-xs text-neutral-500">DRIX Brand Studio · Version {active.version}</p>
        </section>
      )}
    </div>
  );
}
