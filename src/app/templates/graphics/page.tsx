import { requireStudioUser } from "@/lib/studio-data";
import { StudioShell } from "@/components/studio-shell";
import { GraphicsTemplateDesigner, type CloudBrandKit, type CloudBrandLogo } from "./graphics-template-designer";

export default async function GraphicsTemplatesPage({
  searchParams
}: {
  searchParams?: Promise<{
    mode?: string | string[];
    item?: string | string[];
    deck?: string | string[];
    artboard?: string | string[];
    template?: string | string[];
  }>;
}) {
  const { supabase, user, displayName } = await requireStudioUser();
  const resolvedParams = (await searchParams) ?? {};
  const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) || undefined;
  const initialParams = {
    mode: first(resolvedParams.mode),
    item: first(resolvedParams.item),
    deck: first(resolvedParams.deck),
    artboard: first(resolvedParams.artboard),
    template: first(resolvedParams.template)
  };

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
      sectionTitle="DRIX Design Studio"
      sectionSubtitle="Posters, video intros & outros, presentations, photos, 1,500+ vector elements and live broadcast sync"
    >
      <GraphicsTemplateDesigner
        cloudBrandKits={cloudBrandKits}
        cloudLogos={cloudLogos}
        initialParams={initialParams}
      />
    </StudioShell>
  );
}
