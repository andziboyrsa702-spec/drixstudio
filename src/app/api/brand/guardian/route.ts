import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireUserCapability } from "@/lib/server/effective-entitlements";
import { normalizeBrandIdentity, type BrandIdentity, type BrandKit } from "@/lib/brand-engine";
import { evaluateBrandGuardianDeterministic } from "@/lib/brand-intelligence";
import { analyzeCreativeWithVision } from "@/lib/server/brand-vision";

export const maxDuration = 60;

const CREATIVE_TYPES = new Set(["poster", "ad", "thumbnail", "social", "presentation", "other"] as const);

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const url = new URL(request.url);
  const kitId = url.searchParams.get("kitId")?.trim() ?? "";
  if (!kitId) return NextResponse.json({ error: "kitId is required." }, { status: 400 });

  const { data, error } = await supabase
    .from("brand_guardian_audits")
    .select("*")
    .eq("brand_kit_id", kitId)
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    // Graceful fallback when additive migration has not been applied yet.
    return NextResponse.json({ audits: [], tableReady: false }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ audits: data ?? [], tableReady: true }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const gate = await requireUserCapability(supabase, user.id, "livingBrandBook", "Brand Guardian Compliance Audit");
  if (!gate.ok) return gate.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Valid JSON required." }, { status: 400 });
  }

  const kitId = typeof body.kitId === "string" ? body.kitId.trim() : "";
  const creativeName = typeof body.creativeName === "string" ? body.creativeName.trim().slice(0, 160) : "Uploaded Creative";
  const creativeTypeRaw = typeof body.creativeType === "string" ? body.creativeType : "poster";
  const creativeType = (CREATIVE_TYPES.has(creativeTypeRaw as never) ? creativeTypeRaw : "poster") as
    | "poster"
    | "ad"
    | "thumbnail"
    | "social"
    | "presentation"
    | "other";
  const extractedHexes = Array.isArray(body.extractedHexes)
    ? body.extractedHexes.filter((h): h is string => typeof h === "string" && /^#?[0-9a-f]{3,6}$/i.test(h.trim())).slice(0, 10)
    : [];
  const width = Math.max(0, Math.min(20000, Number(body.width) || 0));
  const height = Math.max(0, Math.min(20000, Number(body.height) || 0));
  const mimeType = typeof body.mimeType === "string" ? body.mimeType.slice(0, 60) : null;
  const copyText = typeof body.copyText === "string" ? body.copyText.slice(0, 4000) : "";
  const imageDataUrl = typeof body.imageDataUrl === "string" && body.imageDataUrl.length <= 8_500_000 ? body.imageDataUrl : "";

  if (!kitId) return NextResponse.json({ error: "kitId is required." }, { status: 400 });

  const { data: kitRow, error: kitErr } = await supabase
    .from("brand_kits")
    .select("id, name, description, status, version, project_id, identity_data, review_note")
    .eq("id", kitId)
    .eq("owner_id", user.id)
    .single();

  if (kitErr || !kitRow) {
    return NextResponse.json({ error: "Brand identity not found." }, { status: 404 });
  }

  const kit: BrandKit = {
    id: kitRow.id,
    name: kitRow.name,
    description: kitRow.description,
    status: kitRow.status,
    version: kitRow.version,
    project_id: kitRow.project_id,
    review_note: kitRow.review_note ?? "",
    identity: normalizeBrandIdentity(kitRow.identity_data as Partial<BrandIdentity>)
  };

  const measured = evaluateBrandGuardianDeterministic({
    kit,
    extractedHexes,
    width,
    height,
    mimeType,
    creativeType,
    copyText
  });

  const vision = imageDataUrl
    ? await analyzeCreativeWithVision({ imageDataUrl, creativeType, copyText, kit })
    : {
        usedVision: false,
        provider: "none" as const,
        model: "deterministic",
        note: "Deterministic audit complete.",
        logoDetected: null,
        logoVariationAssessment: "No image attached for vision check.",
        typographyAssessment: "No image attached for vision check.",
        findings: []
      };

  const allFindings = [...measured.findings, ...vision.findings];
  const criticalCount = vision.findings.filter((f) => f.severity === "critical").length;
  const warningCount = vision.findings.filter((f) => f.severity === "warning").length;
  const adjustedScore = vision.usedVision
    ? Math.max(0, Math.min(100, measured.overallScore - criticalCount * 8 - warningCount * 3))
    : measured.overallScore;

  const recordPayload = {
    brand_kit_id: kit.id,
    owner_id: user.id,
    creative_name: creativeName,
    creative_type: creativeType,
    overall_score: adjustedScore,
    pillar_scores: measured.pillarScores,
    findings: allFindings,
    corrections: measured.corrections,
    measured_metrics: {
      width,
      height,
      mimeType,
      colorMatches: measured.colorMatches,
      voiceResult: measured.voiceResult
    },
    provider_meta: {
      usedVision: vision.usedVision,
      provider: vision.provider,
      model: vision.model,
      note: vision.note,
      logoDetected: vision.logoDetected,
      logoVariationAssessment: vision.logoVariationAssessment,
      typographyAssessment: vision.typographyAssessment
    }
  };

  let savedId: string | null = null;
  let persisted = false;
  const { data: inserted } = await supabase
    .from("brand_guardian_audits")
    .insert(recordPayload)
    .select("id, created_at")
    .single();
  if (inserted?.id) {
    savedId = inserted.id;
    persisted = true;
  }

  return NextResponse.json(
    {
      audit: {
        id: savedId ?? `local-${Date.now()}`,
        created_at: inserted?.created_at ?? new Date().toISOString(),
        ...recordPayload
      },
      persisted
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
