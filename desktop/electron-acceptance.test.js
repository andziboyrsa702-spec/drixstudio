const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  isAllowedAuthUrl,
  isAllowedAppNavigation,
  isAllowedMediaPermission,
  isTrustedAppUrl
} = require("./security-policy.js");

const app = "http://localhost:4000";
const supabase = "https://project-ref.supabase.co";

test("OAuth provider navigation is limited to configured identity origins", () => {
  assert.equal(isAllowedAppNavigation("https://accounts.google.com/o/oauth2/v2/auth", app, supabase), true);
  assert.equal(isAllowedAppNavigation("https://login.microsoftonline.com/common/oauth2/v2.0/authorize", app, supabase), true);
  assert.equal(isAllowedAppNavigation(supabase + "/auth/v1/authorize", app, supabase), true);
  assert.equal(isAllowedAppNavigation("https://attacker.example/oauth", app, supabase), false);
  assert.equal(isAllowedAuthUrl("https://project-ref.supabase.co.attacker.example/", supabase), false);
});

test("camera, microphone and display capture permissions are scoped to the app origin", () => {
  for (const permission of ["media", "audioCapture", "display-capture"]) {
    assert.equal(isAllowedMediaPermission(permission, app + "/live", app), true);
    assert.equal(isAllowedMediaPermission(permission, "https://accounts.google.com/", app), false);
  }
  assert.equal(isAllowedMediaPermission("geolocation", app, app), false);
});

test("OAuth pages do not receive the privileged preload bridge", () => {
  const preload = fs.readFileSync(path.join(__dirname, "preload.js"), "utf8");
  assert.match(preload, /if \(trustedOrigin && currentOrigin === trustedOrigin\)/);
  assert.match(preload, /contextBridge\.exposeInMainWorld\("drixDesktop"/);
  assert.equal(isTrustedAppUrl("https://accounts.google.com/", app), false);
});

test("OAuth callback navigation returns only to the configured application origin", () => {
  assert.equal(isAllowedAppNavigation(app + "/auth/callback?code=test", app, supabase), true);
  assert.equal(isAllowedAppNavigation("javascript:alert(1)", app, supabase), false);
});
