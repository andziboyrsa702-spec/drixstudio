import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createAdminClient } from "./supabase/admin";
import { isSocialPlatformId, type SocialPlatformId } from "./social-platforms";

export type StoredConnectionSecrets = {
  access_token?: string;
  refresh_token?: string;
  expires_at?: string | null;
  scope?: string;
  token_type?: string;
  stream_key?: string;
  custom_server_url?: string;
  avatar_url?: string;
  channel_url?: string;
  auth_method?: "oauth" | "stream-key";
  page_id?: string;
  page_access_token?: string;
  broadcaster_id?: string;
};

export type PublicSocialConnection = {
  platform: SocialPlatformId;
  accountId: string;
  accountName: string;
  avatarUrl: string | null;
  channelUrl: string | null;
  authMethod: "oauth" | "stream-key";
  liveReady: boolean;
  expiresAt: string | null;
};

export type FullSocialConnection = PublicSocialConnection & {
  secrets: StoredConnectionSecrets;
};

type LocalVaultEntry = {
  platform: SocialPlatformId;
  provider_account_id: string;
  account_name: string;
  ciphertext: string;
  iv: string;
  tag: string;
  scopes: string[];
  expires_at: string | null;
  updated_at: string;
};

let warnedMissingVaultKey = false;

export function resolveSocialEncryptionKey(env: Record<string, string | undefined> = process.env): Buffer {
  const explicit = env.PUBLISHING_TOKEN_ENCRYPTION_KEY?.trim() ?? "";
  if (explicit) {
    const buf = /^[0-9a-f]{64}$/i.test(explicit)
      ? Buffer.from(explicit, "hex")
      : Buffer.from(explicit, "base64");
    if (buf.byteLength !== 32) {
      throw new Error("PUBLISHING_TOKEN_ENCRYPTION_KEY must encode exactly 32 bytes (base64 or 64-char hex).");
    }
    return buf;
  }
  // Never fall back to NEXT_PUBLIC_* keys or hardcoded literal strings.
  const serverSecret = env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  if (serverSecret) {
    if (!warnedMissingVaultKey && env === process.env) {
      warnedMissingVaultKey = true;
      console.warn(
        "[DRIX Security] PUBLISHING_TOKEN_ENCRYPTION_KEY is not set; deriving vault key from server-only credential. Configure a dedicated 32-byte PUBLISHING_TOKEN_ENCRYPTION_KEY before public launch."
      );
    }
    return createHash("sha256").update(`drix-social-aes256:${serverSecret}`).digest();
  }
  throw new Error(
    "Publishing token encryption is not configured on the server. Set PUBLISHING_TOKEN_ENCRYPTION_KEY (32 bytes)."
  );
}

function deriveEncryptionKey(): Buffer {
  return resolveSocialEncryptionKey(process.env);
}

function encryptSecrets(secrets: StoredConnectionSecrets): { ciphertext: string; iv: string; tag: string } {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveEncryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(secrets), "utf8"),
    cipher.final()
  ]);
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64")
  };
}

function decryptSecrets(payload: { ciphertext: string; iv: string; tag: string }): StoredConnectionSecrets {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    deriveEncryptionKey(),
    Buffer.from(payload.iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, "base64")),
    decipher.final()
  ]).toString("utf8");
  return JSON.parse(plain) as StoredConnectionSecrets;
}

function hasAdminSupabase(): boolean {
  return Boolean(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function localVaultFilePath(userId: string): string {
  const dir = path.join(os.tmpdir(), ".drix-studio-connections");
  const hash = createHash("sha256").update(userId).digest("hex").slice(0, 32);
  return path.join(dir, `${hash}.enc.json`);
}

function readLocalVault(userId: string): LocalVaultEntry[] {
  try {
    const file = localVaultFilePath(userId);
    if (!fs.existsSync(file)) return [];
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
    return Array.isArray(parsed) ? (parsed as LocalVaultEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocalVault(userId: string, entries: LocalVaultEntry[]): void {
  const file = localVaultFilePath(userId);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(entries, null, 2), { mode: 0o600 });
  fs.renameSync(temp, file);
}

function toPublicConnection(
  platform: SocialPlatformId,
  accountId: string,
  accountName: string,
  expiresAt: string | null,
  secrets: StoredConnectionSecrets
): PublicSocialConnection {
  const authMethod: "oauth" | "stream-key" =
    secrets.auth_method || (secrets.access_token ? "oauth" : "stream-key");
  const liveReady = Boolean(secrets.stream_key || secrets.access_token);
  return {
    platform,
    accountId,
    accountName,
    avatarUrl: secrets.avatar_url ?? null,
    channelUrl: secrets.channel_url ?? null,
    authMethod,
    liveReady,
    expiresAt
  };
}

/**
 * Lists all connected social/streaming accounts for a user (safe public metadata only).
 * Merges cloud Supabase `social_connections` (when service role key is set) with the
 * encrypted local studio vault so connections work identically in Desktop, local dev, and Cloud.
 */
export async function listUserConnections(userId: string): Promise<PublicSocialConnection[]> {
  const byPlatform = new Map<SocialPlatformId, PublicSocialConnection>();

  // 1. Read local encrypted vault entries first
  for (const entry of readLocalVault(userId)) {
    if (!isSocialPlatformId(entry.platform)) continue;
    try {
      const secrets = decryptSecrets({
        ciphertext: entry.ciphertext,
        iv: entry.iv,
        tag: entry.tag
      });
      byPlatform.set(
        entry.platform,
        toPublicConnection(
          entry.platform,
          entry.provider_account_id,
          entry.account_name,
          entry.expires_at,
          secrets
        )
      );
    } catch {
      // Skip corrupted/stale local entry cleanly
    }
  }

  // 2. Overlay authoritative cloud Supabase records when admin client is available
  if (hasAdminSupabase()) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from("social_connections")
        .select("platform, provider_account_id, account_name, token_ciphertext, token_iv, token_tag, expires_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: true });
      for (const row of data ?? []) {
        if (!isSocialPlatformId(row.platform)) continue;
        let secrets: StoredConnectionSecrets = {};
        try {
          secrets = decryptSecrets({
            ciphertext: row.token_ciphertext,
            iv: row.token_iv,
            tag: row.token_tag
          });
        } catch {
          secrets = { auth_method: "oauth" };
        }
        byPlatform.set(
          row.platform,
          toPublicConnection(
            row.platform,
            row.provider_account_id,
            row.account_name,
            row.expires_at,
            secrets
          )
        );
      }
    } catch {
      // Local vault already populated cleanly
    }
  }

  return Array.from(byPlatform.values());
}

/** Loads a user's connection including decrypted OAuth tokens / stream key (server-only). */
export async function getUserConnectionWithSecrets(
  userId: string,
  platform: SocialPlatformId
): Promise<FullSocialConnection | null> {
  if (hasAdminSupabase()) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from("social_connections")
        .select("platform, provider_account_id, account_name, token_ciphertext, token_iv, token_tag, expires_at")
        .eq("user_id", userId)
        .eq("platform", platform)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (data) {
        const secrets = decryptSecrets({
          ciphertext: data.token_ciphertext,
          iv: data.token_iv,
          tag: data.token_tag
        });
        return {
          ...toPublicConnection(platform, data.provider_account_id, data.account_name, data.expires_at, secrets),
          secrets
        };
      }
    } catch {
      // Fall through to local encrypted vault
    }
  }

  const localEntry = readLocalVault(userId).find(e => e.platform === platform);
  if (!localEntry) return null;
  try {
    const secrets = decryptSecrets({
      ciphertext: localEntry.ciphertext,
      iv: localEntry.iv,
      tag: localEntry.tag
    });
    return {
      ...toPublicConnection(
        platform,
        localEntry.provider_account_id,
        localEntry.account_name,
        localEntry.expires_at,
        secrets
      ),
      secrets
    };
  } catch {
    return null;
  }
}

/** Saves an encrypted connection to Supabase (when configured) and the local vault. */
export async function saveUserConnection(
  userId: string,
  input: {
    platform: SocialPlatformId;
    accountId: string;
    accountName: string;
    secrets: StoredConnectionSecrets;
    scopes?: string[];
    expiresAt?: string | null;
  }
): Promise<PublicSocialConnection> {
  const encrypted = encryptSecrets(input.secrets);
  const nowIso = new Date().toISOString();
  const safeName = input.accountName.trim().slice(0, 160) || `${input.platform} account`;
  const expiresAt = input.expiresAt ?? input.secrets.expires_at ?? null;

  // Always write local encrypted vault so external-browser -> desktop handoff works immediately
  const existing = readLocalVault(userId).filter(e => e.platform !== input.platform);
  existing.push({
    platform: input.platform,
    provider_account_id: input.accountId,
    account_name: safeName,
    ciphertext: encrypted.ciphertext,
    iv: encrypted.iv,
    tag: encrypted.tag,
    scopes: input.scopes ?? [],
    expires_at: expiresAt,
    updated_at: nowIso
  });
  writeLocalVault(userId, existing);

  // Also persist to Supabase `social_connections` when service role key is present
  // (existing table constraint allows youtube, tiktok, instagram, facebook)
  if (hasAdminSupabase() && input.platform !== "twitch") {
    try {
      const admin = createAdminClient();
      await admin.from("social_connections").upsert(
        {
          user_id: userId,
          platform: input.platform,
          provider_account_id: input.accountId,
          account_name: safeName,
          token_ciphertext: encrypted.ciphertext,
          token_iv: encrypted.iv,
          token_tag: encrypted.tag,
          scopes: input.scopes ?? [],
          expires_at: expiresAt,
          updated_at: nowIso
        },
        { onConflict: "user_id,platform,provider_account_id" }
      );
    } catch {
      // Local vault already saved cleanly
    }
  }

  return toPublicConnection(input.platform, input.accountId, safeName, expiresAt, input.secrets);
}

/** Disconnects a platform cleanly from both cloud DB and local encrypted vault. */
export async function deleteUserConnection(userId: string, platform: SocialPlatformId): Promise<void> {
  const remaining = readLocalVault(userId).filter(e => e.platform !== platform);
  writeLocalVault(userId, remaining);

  if (hasAdminSupabase()) {
    try {
      const admin = createAdminClient();
      await admin
        .from("social_connections")
        .delete()
        .eq("user_id", userId)
        .eq("platform", platform);
    } catch {
      // ignore
    }
  }
}

// ── SIGNED EXTERNAL-BROWSER OAUTH CONNECT TICKETS (OBS-STYLE NATIVE HANDOFF) ──
export type OAuthConnectTicketPayload = {
  userId: string;
  platform: SocialPlatformId;
  returnTo: string;
  exp: number;
};

function ticketSigningSecret(): Buffer {
  return createHash("sha256").update(deriveEncryptionKey()).update("oauth-ticket-v1").digest();
}

export function createOAuthConnectTicket(
  userId: string,
  platform: SocialPlatformId,
  returnTo = "/live",
  ttlSeconds = 600
): string {
  const payload: OAuthConnectTicketPayload = {
    userId,
    platform,
    returnTo,
    exp: Math.floor(Date.now() / 1000) + Math.max(60, Math.min(1800, ttlSeconds))
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", ticketSigningSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyOAuthConnectTicket(rawTicket: string | null | undefined): OAuthConnectTicketPayload | null {
  if (!rawTicket || typeof rawTicket !== "string") return null;
  const parts = rawTicket.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = createHmac("sha256", ticketSigningSecret()).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as OAuthConnectTicketPayload;
    if (!payload.userId || !isSocialPlatformId(payload.platform)) return null;
    if (!Number.isFinite(payload.exp) || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Reports which platforms have direct 1-click OAuth ready (without exposing env var names). */
export function getAvailableOAuthProviders(): Record<SocialPlatformId, { oauthMode: "direct" | "google-bridge" | "guided" }> {
  const hasGoogleDirect = Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET);
  const hasSupabaseGoogle = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const hasMeta = Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
  const hasTwitch = Boolean(process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET);
  const hasTikTok = Boolean(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET);

  return {
    youtube: { oauthMode: hasGoogleDirect ? "direct" : hasSupabaseGoogle ? "google-bridge" : "guided" },
    facebook: { oauthMode: hasMeta ? "direct" : "guided" },
    instagram: { oauthMode: hasMeta ? "direct" : "guided" },
    twitch: { oauthMode: hasTwitch ? "direct" : "guided" },
    tiktok: { oauthMode: hasTikTok ? "direct" : "guided" }
  };
}
