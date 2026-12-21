import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { GraphicsTemplateDesigner, type CloudBrandKit, type CloudBrandLogo } from "./graphics-template-designer";

export default async function GraphicsTemplatesPage() {
  const { supabase, user, displayName } = await requireStudioUser();

  const [{ data: brandRows }, { data: imageAssets }] = await Promise.all([
    supabase
      .from("brand_kits")
      .select("id, name, identity_data")
      .eq("owner_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("media_assets")
      .select("id, original_filename, object_path")
      .eq("media_type", "image")
      .order("created_at", { ascending: false })
      .limit(60)
  ]);

  const cloudBrandKits: CloudBrandKit[] = (brandRows ?? []).map((row) => {
    const idata = (row.identity_data && typeof row.identity_data === "object"
      ? row.identity_data
      : {}) as Record<string, unknown>;
    return {
      id: row.id,
      name: row.name,
      primaryColor: typeof idata.primaryColor === "string" ? idata.primaryColor : "#f4f4f4",
      accentColor: typeof idata.accentColor === "string" ? idata.accentColor : "#ed1c2b",
      surfaceColor: typeof idata.surfaceColor === "string" ? idata.surfaceColor : "#0e0e0e",
      textColor: typeof idata.textColor === "string" ? idata.textColor : "#ffffff",
      fontFamily: typeof idata.fontFamily === "string" ? idata.fontFamily : "Inter, sans-serif",
      lowerThirdTitle: typeof idata.lowerThirdTitle === "string" ? idata.lowerThirdTitle : "",
      lowerThirdSubtitle: typeof idata.lowerThirdSubtitle === "string" ? idata.lowerThirdSubtitle : ""
    };
  });

  // Single batched signed-URL call instead of up to 60 individual N+1 requests.
  const assets = imageAssets ?? [];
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

  const cloudLogos: CloudBrandLogo[] = assets
    .map((item) => {
      const url = signedMap.get(item.object_path);
      if (!url) return null;
      return {
        id: item.id,
        name: item.original_filename,
        url
      };
    })
    .filter((item): item is CloudBrandLogo => item !== null);

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Live Graphics & Motion Studio"
      sectionSubtitle="DRIX STUDIO live broadcast & graphics designer with real-time layers, motion presets, transparent PNG export and instant Live Studio sync"
    >
      <GraphicsTemplateDesigner cloudBrandKits={cloudBrandKits} cloudLogos={cloudLogos} />
    </StudioShell>
  );
}
