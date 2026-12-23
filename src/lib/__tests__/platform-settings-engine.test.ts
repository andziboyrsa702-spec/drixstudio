import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_PLATFORM_PREFERENCES,
  formatExportFilenamePreview,
  normalizePlatformPreferences,
  parseImportedSettingsProfile,
  resolveEffectiveSettings,
  searchSettings,
  serializeSettingsProfile,
  SETTINGS_CATEGORIES,
} from "../platform-settings-engine.ts";

test("all 14 structured settings categories exist", () => {
  assert.equal(SETTINGS_CATEGORIES.length, 14);
  const ids = new Set(SETTINGS_CATEGORIES.map(c => c.id));
  assert.equal(ids.size, 14);
  assert.ok(ids.has("diagnostics"));
  assert.ok(ids.has("accessibility"));
  assert.ok(ids.has("integrations"));
});

test("normalizePlatformPreferences clamps bounds and preserves core defaults", () => {
  const normalized = normalizePlatformPreferences({
    defaultResolution: "invalid",
    defaultFps: 120,
    autosaveSeconds: 999,
    exportBitrateMbps: 1,
    exportNamingTemplate: "clip<>:name",
    defaultScheduleTimezone: "bad timezone!",
  });
  assert.equal(normalized.defaultResolution, "1080p");
  assert.equal(normalized.defaultFps, 30);
  assert.equal(normalized.autosaveSeconds, 120);
  assert.equal(normalized.exportBitrateMbps, 2);
  assert.equal(normalized.exportNamingTemplate, "clipname");
  assert.equal(normalized.defaultScheduleTimezone, DEFAULT_PLATFORM_PREFERENCES.defaultScheduleTimezone);
});

test("resolveEffectiveSettings obeys precedence and workspace enforcement", () => {
  const normal = resolveEffectiveSettings({
    workspace: { defaultResolution: "1440p", exportCodec: "h265" },
    workspaceEnforced: false,
    project: { defaultResolution: "4k" },
    personal: { defaultResolution: "1080p" },
    device: { previewQuality: "quarter" },
  });
  assert.equal(normal.effective.defaultResolution, "1080p");
  assert.equal(normal.sources.defaultResolution, "personal");
  assert.equal(normal.effective.exportCodec, "h265");
  assert.equal(normal.sources.exportCodec, "workspace");
  assert.equal(normal.effective.previewQuality, "quarter");
  assert.equal(normal.sources.previewQuality, "device");

  const enforced = resolveEffectiveSettings({
    workspace: { defaultResolution: "4k" },
    workspaceEnforced: true,
    personal: { defaultResolution: "1080p" },
  });
  assert.equal(enforced.effective.defaultResolution, "4k");
  assert.equal(enforced.sources.defaultResolution, "workspace-enforced");
});

test("searchSettings finds controls by keyword and category", () => {
  const mfa = searchSettings("authenticator");
  assert.ok(mfa.some(hit => hit.categoryId === "security"));
  const bitrate = searchSettings("prores");
  assert.ok(bitrate.some(hit => hit.categoryId === "production"));
  assert.deepEqual(searchSettings("   "), []);
});

test("settings profile serialize & import round-trip validates format", () => {
  const serialized = serializeSettingsProfile("Broadcast 4K", {
    ...DEFAULT_PLATFORM_PREFERENCES,
    defaultResolution: "4k",
    defaultFps: 60,
  });
  const parsed = parseImportedSettingsProfile(serialized);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.profile.name, "Broadcast 4K");
    assert.equal(parsed.profile.preferences.defaultResolution, "4k");
    assert.equal(parsed.profile.preferences.defaultFps, 60);
  }
  const bad = parseImportedSettingsProfile({ schema: "other", name: "Nope" });
  assert.equal(bad.ok, false);
});

test("formatExportFilenamePreview expands safe tokens", () => {
  assert.equal(
    formatExportFilenamePreview("{project}_{resolution}_{fps}fps_{date}", "My Episode!", "4k", 60),
    "My_Episode_4k_60fps_2026-12-23"
  );
});
