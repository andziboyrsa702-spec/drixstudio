import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { normalizeBrandIdentity, type BrandIdentity, type BrandKit } from "@/lib/brand-engine";
import { BrandStudioClient } from "./brand-studio-client";

export default async function BrandPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [
    { data: projects },
    { data: imageAssets },
    { data: brandRows },
    { data: templateRows },
    { data: versionRows }
  ] = await Promise.all([
    supabase.from("projects").select("id, name").order("updated_at", { ascending: false }),
    supabase
      .from("media_assets")
      .select("id, project_id, object_path, original_filename, mime_type, size_bytes, metadata")
      .eq("media_type", "image")
      .order("created_at", { ascending: false })
      .limit(250),
    supabase
      .from("brand_kits")
      .select("id, name, description, status, version, project_id, identity_data, review_note, updated_at")
      .eq("owner_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("brand_graphic_templates")
      .select("id, name, category, template_data, is_favorite, brand_kit_id")
      .eq("owner_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(200),
    supabase
      .from("brand_kit_versions")
      .select("id, brand_kit_id, version, snapshot, created_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100)
  ]);

  const projectList = projects ?? [];
  const projectMap = new Map(projectList.map((p) => [p.id, p.name]));
  const assets = imageAssets ?? [];

  // Single batched signed-URL call instead of up to 250 N+1 HTTP round-trips.
  const signedMap = new Map<string, string>();
  const paths = assets.map((a) => a.object_path).filter((p): p is string => Boolean(p));
  if (paths.length > 0) {
    const { data: batchSigned } = await supabase.storage
      .from("project-media")
      .createSignedUrls(paths, 3600);
    for (const entry of batchSigned ?? []) {
      if (entry.path && entry.signedUrl) {
        signedMap.set(entry.path, entry.signedUrl);
      }
    }
  }

  const logos = assets.map((item) => ({
    id: item.id,
    project_id: item.project_id,
    projectName: projectMap.get(item.project_id) ?? "Project",
    original_filename: item.original_filename,
    mime_type: item.mime_type,
    size_bytes: item.size_bytes,
    metadata: (item.metadata ?? {}) as Record<string, unknown>,
    signedUrl: signedMap.get(item.object_path) ?? null
  }));

  const kits: BrandKit[] = (brandRows ?? []).map((row) => ({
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

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Brand Studio"
      sectionSubtitle="Identities, colour systems, typography, assets, templates, version diffs and token exports"
    >
      <BrandStudioClient
        projects={projectList}
        initialLogos={logos}
        initialKits={kits}
        initialTemplates={templateRows ?? []}
        initialVersions={versionRows ?? []}
        userId={user.id}
      />
    </StudioShell>
  );
}
