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

  const cloudBrandKits: CloudBrandKit[] = (brandRows ?? []).map(row => {
    const idata = (row.identity_data && typeof row.identity_data === "object"
      ? row.identity_data
      : {}) as Record<string, unknown>;
    return {
      id: row.id,
      name: row.name,
      primaryColor: typeof idata.primaryColor === "string" ? idata.primaryColor : "#c2ccd8",
      accentColor: typeof idata.accentColor === "string" ? idata.accentColor : "#ed1c2b",
      surfaceColor: typeof idata.surfaceColor === "string" ? idata.surfaceColor : "#10151d",
      textColor: typeof idata.textColor === "string" ? idata.textColor : "#ffffff",
      fontFamily: typeof idata.fontFamily === "string" ? idata.fontFamily : "Inter, sans-serif",
      lowerThirdTitle: typeof idata.lowerThirdTitle === "string" ? idata.lowerThirdTitle : "",
      lowerThirdSubtitle: typeof idata.lowerThirdSubtitle === "string" ? idata.lowerThirdSubtitle : ""
    };
  });

  const cloudLogos: CloudBrandLogo[] = (
    await Promise.all(
      (imageAssets ?? []).map(async item => {
        const { data } = await supabase.storage.from("project-media").createSignedUrl(item.object_path, 3600);
        if (!data?.signedUrl) return null;
        return {
          id: item.id,
          name: item.original_filename,
          url: data.signedUrl
        };
      })
    )
  ).filter((item): item is CloudBrandLogo => item !== null);

  return (
    <StudioShell
      userEmail={user.email ?? ""}
      displayName={displayName}
      sectionTitle="Live Graphics & Motion Studio"
      sectionSubtitle="Canva & Adobe-style live broadcast template designer with real-time layers, motion presets, transparent PNG export and instant Live Studio sync"
    >
      <GraphicsTemplateDesigner cloudBrandKits={cloudBrandKits} cloudLogos={cloudLogos} />
    </StudioShell>
  );
}
