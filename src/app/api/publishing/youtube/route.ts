import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserConnectionWithSecrets, saveUserConnection } from "@/lib/social-connections-store";
import { canUserEditProject } from "@/lib/server-project-access";

export const runtime = "nodejs";

type TokenPayload = {
  access_token: string;
  refresh_token?: string;
  expires_at?: string | null;
  scope?: string;
};

async function refreshGoogleToken(refreshToken: string) {
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("YouTube OAuth client credentials are not configured.");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token"
    }),
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok || typeof data.access_token !== "string") {
    throw new Error("YouTube access token refresh failed. Reconnect the account.");
  }
  return data;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in before publishing." }, { status: 401 });

  let body: { exportId?: unknown; title?: unknown; description?: unknown; visibility?: unknown };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "A valid JSON request is required." }, { status: 400 }); }

  const exportId = typeof body.exportId === "string" ? body.exportId : "";
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 100) : "";
  const description = typeof body.description === "string" ? body.description.slice(0, 5000) : "";
  const visibility = body.visibility === "public" || body.visibility === "private" ? body.visibility : "unlisted";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(exportId) || !title) {
    return NextResponse.json({ error: "Select a finished export and provide a title." }, { status: 400 });
  }

  const { data: job, error: jobError } = await supabase
    .from("render_jobs")
    .select("id, project_id, status, output_bucket, output_path, output_mime_type, output_size_bytes")
    .eq("id", exportId)
    .maybeSingle();
  if (jobError || !job) return NextResponse.json({ error: "Export not found or access denied." }, { status: 404 });
  if (job.status !== "succeeded" || !job.output_path || job.output_mime_type !== "video/mp4") {
    return NextResponse.json({ error: "Only completed MP4 exports can be published." }, { status: 409 });
  }
  if (!(await canUserEditProject(supabase, user.id, job.project_id))) {
    return NextResponse.json({ error: "Project owner or editor access is required to publish this export." }, { status: 403 });
  }
  const size = Number(job.output_size_bytes ?? 0);
  if (!Number.isSafeInteger(size) || size < 1 || size > 2_000_000_000) {
    return NextResponse.json({ error: "Export size is invalid or exceeds the supported 2 GB upload limit." }, { status: 413 });
  }

  const connection = await getUserConnectionWithSecrets(user.id, "youtube");
  if (!connection) {
    return NextResponse.json({ error: "Connect your YouTube account before publishing." }, { status: 409 });
  }

  let tokens: TokenPayload = {
    access_token: connection.secrets.access_token || "",
    refresh_token: connection.secrets.refresh_token,
    expires_at: connection.expiresAt,
    scope: connection.secrets.scope
  };

  if (!tokens.access_token) {
    return NextResponse.json({ error: "Reconnect your YouTube account with Google to upload directly." }, { status: 409 });
  }
  const expiresSoon = !connection.expiresAt || new Date(connection.expiresAt).getTime() < Date.now() + 60_000;
  if (expiresSoon && tokens.refresh_token && process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET) {
    try {
      const refreshed = await refreshGoogleToken(tokens.refresh_token);
      tokens = {
        ...tokens,
        access_token: String(refreshed.access_token),
        expires_at: new Date(Date.now() + Number(refreshed.expires_in ?? 3600) * 1000).toISOString()
      };
      await saveUserConnection(user.id, {
        platform: "youtube",
        accountId: connection.accountId,
        accountName: connection.accountName,
        expiresAt: tokens.expires_at,
        secrets: {
          ...connection.secrets,
          access_token: tokens.access_token,
          expires_at: tokens.expires_at
        }
      });
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : "YouTube sign-in expired. Please reconnect YouTube." }, { status: 401 });
    }
  }

  const { data: signed, error: signedError } = await supabase.storage
    .from(job.output_bucket)
    .createSignedUrl(job.output_path, 900);
  if (signedError || !signed?.signedUrl) return NextResponse.json({ error: "Could not create a secure export download URL." }, { status: 500 });

  try {
    const source = await fetch(signed.signedUrl, { cache: "no-store" });
    if (!source.ok || !source.body) throw new Error("Could not read the completed MP4 export.");
    const initiation = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": "video/mp4",
        "X-Upload-Content-Length": String(size)
      },
      body: JSON.stringify({
        snippet: { title, description },
        status: { privacyStatus: visibility, selfDeclaredMadeForKids: false }
      }),
      cache: "no-store"
    });
    if (!initiation.ok) {
      await source.body.cancel();
      const detail = await initiation.text();
      throw new Error(`YouTube upload initialization failed (${initiation.status}): ${detail.slice(0, 500)}`);
    }
    const uploadUrl = initiation.headers.get("Location");
    if (!uploadUrl) {
      await source.body.cancel();
      throw new Error("YouTube did not return a resumable upload URL.");
    }
    const uploadOptions = {
      method: "PUT",
      headers: { "Content-Type": "video/mp4", "Content-Length": String(size) },
      body: source.body,
      duplex: "half"
    } as RequestInit & { duplex: "half" };
    const uploaded = await fetch(uploadUrl, uploadOptions);
    const result = await uploaded.json().catch(() => ({})) as Record<string, unknown>;
    if (!uploaded.ok || typeof result.id !== "string") {
      throw new Error(`YouTube video upload failed (${uploaded.status}): ${String(result.error ?? "Unknown provider response").slice(0, 500)}`);
    }
    return NextResponse.json({
      videoId: result.id,
      url: `https://www.youtube.com/watch?v=${result.id}`,
      status: "uploaded"
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "YouTube publishing failed."
    }, { status: 502 });
  }
}
