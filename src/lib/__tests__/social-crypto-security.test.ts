import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { resolveSocialEncryptionKey } from "../social-connections-store.ts";

test("resolveSocialEncryptionKey accepts valid 32-byte hex and base64 keys", () => {
  const hexKey = randomBytes(32).toString("hex");
  const fromHex = resolveSocialEncryptionKey({ PUBLISHING_TOKEN_ENCRYPTION_KEY: hexKey });
  assert.equal(fromHex.byteLength, 32);

  const b64Key = randomBytes(32).toString("base64");
  const fromB64 = resolveSocialEncryptionKey({ PUBLISHING_TOKEN_ENCRYPTION_KEY: b64Key });
  assert.equal(fromB64.byteLength, 32);
});

test("resolveSocialEncryptionKey rejects malformed explicit key", () => {
  assert.throws(
    () => resolveSocialEncryptionKey({ PUBLISHING_TOKEN_ENCRYPTION_KEY: "too-short" }),
    /32 bytes/
  );
});

test("resolveSocialEncryptionKey refuses to fall back to NEXT_PUBLIC keys or hardcoded defaults", () => {
  assert.throws(
    () => resolveSocialEncryptionKey({ NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pk_public_only" }),
    /PUBLISHING_TOKEN_ENCRYPTION_KEY/
  );
  assert.throws(
    () => resolveSocialEncryptionKey({}),
    /PUBLISHING_TOKEN_ENCRYPTION_KEY/
  );
});

test("resolveSocialEncryptionKey allows server-only fallback when explicit key is absent", () => {
  const derived = resolveSocialEncryptionKey({ SUPABASE_SECRET_KEY: "sb_secret_server_only_value" });
  assert.equal(derived.byteLength, 32);
});
