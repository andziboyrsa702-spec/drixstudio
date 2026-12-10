import assert from "node:assert/strict";
import testCase from "node:test";
import { decryptPublishingSecret, encryptPublishingSecret } from "../publishing-crypto.js";

process.env.PUBLISHING_TOKEN_ENCRYPTION_KEY = "a".repeat(64);

testCase("publishing token encryption round-trips with authenticated encryption", () => {
  const payload = JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh" });
  const encrypted = encryptPublishingSecret(payload);
  assert.notEqual(encrypted.ciphertext, payload);
  assert.equal(decryptPublishingSecret(encrypted), payload);
  assert.notEqual(encrypted.iv, encryptPublishingSecret(payload).iv);
});

testCase("publishing token encryption rejects tampered ciphertext", () => {
  const encrypted = encryptPublishingSecret("sensitive-token");
  const tampered = { ...encrypted, ciphertext: Buffer.from("tampered").toString("base64") };
  assert.throws(() => decryptPublishingSecret(tampered));
});
