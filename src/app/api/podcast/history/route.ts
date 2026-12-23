import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const projectId = new URL(request.url).searchParams.get("projectId") ?? "";
  if (!UUID.test(projectId)) return NextResponse.json({ error: "Valid projectId required." }, { status: 400 });

  const { data, error } = await supabase
    .from("render_jobs")
    .select("id, status, progress, output_bucket, output_path, output_size_bytes, error_message, created_at, finished_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) return NextResponse.json({ error: "Could not load export history." }, { status: 500 });

  const rows = data ?? [];
  const exportPaths = rows.filter(r => r.status === "succeeded" && r.output_path).map(r => r.output_path as string);
  const signedMap = new Map<string, string>();
  if (exportPaths.length > 0) {
    const { data: batch } = await supabase.storage.from("project-exports").createSignedUrls(exportPaths, 3600);
    for (const entry of batch ?? []) {
      if (entry.path && entry.signedUrl) signedMap.set(entry.path, entry.signedUrl);
    }
  }

  return NextResponse.json(
    {
      jobs: rows.map(r => ({
        id: r.id,
        status: r.status,
        progress: r.progress,
        sizeBytes: r.output_size_bytes,
        errorMessage: r.error_message,
        downloadUrl: r.output_path ? signedMap.get(r.output_path) ?? null : null,
        createdAt: r.created_at,
        finishedAt: r.finished_at,
      })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
