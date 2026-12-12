const test = require("node:test");
const assert = require("node:assert/strict");
const {
  isTrustedAppUrl,
  isAllowedAuthUrl,
  isAllowedAppNavigation,
  isAllowedMediaPermission,
  isSafeExternalUrl,
  isTrustedIpcFrame
} = require("./security-policy.js");

const app = "http://localhost:4000";
const supabase = "https://project-ref.supabase.co";

test("trusts only the exact application origin", () => {
  assert.equal(isTrustedAppUrl("http://localhost:4000/live", app), true);
  assert.equal(isTrustedAppUrl("http://localhost:4000.evil.test/live", app), false);
  assert.equal(isTrustedAppUrl("https://localhost:4000/live", app), false);
  assert.equal(isTrustedAppUrl("http://user@localhost:4000/live", app), false);
});

test("allows only the configured Supabase and known OAuth origins", () => {
  assert.equal(isAllowedAuthUrl(supabase + "/auth/v1/authorize", supabase), true);
  assert.equal(isAllowedAuthUrl("https://accounts.google.com/o/oauth2/auth", supabase), true);
  assert.equal(isAllowedAuthUrl("https://login.microsoftonline.com/common", supabase), true);
  assert.equal(isAllowedAuthUrl("https://project-ref.supabase.co.evil.test/", supabase), false);
  assert.equal(isAllowedAuthUrl("http://accounts.google.com/", supabase), false);
  assert.equal(isAllowedAuthUrl("https://attacker.test/", supabase), false);
});

test("navigation permits the app and only approved auth origins", () => {
  assert.equal(isAllowedAppNavigation(app + "/audio", app, supabase), true);
  assert.equal(isAllowedAppNavigation(supabase + "/auth", app, supabase), true);
  assert.equal(isAllowedAppNavigation("https://attacker.test/", app, supabase), false);
});

test("media permissions are denied outside the trusted application origin", () => {
  assert.equal(isAllowedMediaPermission("media", app + "/live", app), true);
  assert.equal(isAllowedMediaPermission("display-capture", app, app), true);
  assert.equal(isAllowedMediaPermission("media", "https://attacker.test/", app), false);
  assert.equal(isAllowedMediaPermission("geolocation", app, app), false);
});

test("external links are limited to credential-free HTTP and HTTPS URLs", () => {
  assert.equal(isSafeExternalUrl("https://example.com/path"), true);
  assert.equal(isSafeExternalUrl("http://example.com/path"), true);
  assert.equal(isSafeExternalUrl("javascript:alert(1)"), false);
  assert.equal(isSafeExternalUrl("file:///etc/passwd"), false);
  assert.equal(isSafeExternalUrl("https://user:pass@example.com/"), false);
});

test("privileged IPC is accepted only from the trusted main frame", () => {
  assert.equal(isTrustedIpcFrame(app + "/live", true, app), true);
  assert.equal(isTrustedIpcFrame("https://attacker.test/", true, app), false);
  assert.equal(isTrustedIpcFrame(app + "/live", false, app), false);
  assert.equal(isTrustedIpcFrame("", true, app), false);
});
