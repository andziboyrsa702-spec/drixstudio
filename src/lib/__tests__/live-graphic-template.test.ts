import assert from "node:assert/strict";
import test from "node:test";
import { drawLiveGraphicTemplate, parseLiveGraphicTemplate, validateLiveGraphicTemplate, type LiveGraphicCommand, type LiveGraphicTemplate } from "../live-graphic-template.js";

const template: LiveGraphicTemplate = {
  schemaVersion: 1,
  id: "test-news",
  name: "Test News Lower Third",
  category: "News",
  variant: "lower-third",
  eyebrow: "BREAKING",
  title: "Test headline",
  subtitle: "Reporter · Location",
  brandLabel: "DRIX NEWS",
  accent: "#e5484d",
  background: "#101722",
  foreground: "#ffffff",
  muted: "#c2ccd8",
  showLogo: true,
  showEyebrow: true,
  showSubtitle: true,
  showTicker: true,
  tickerText: "Latest news · Live updates",
  titleScale: 100,
  titleY: 760,
  animation: "slide-up",
  animationDurationMs: 650
};

test("live graphic packages validate and round-trip", () => {
  assert.equal(validateLiveGraphicTemplate(template), true);
  assert.deepEqual(parseLiveGraphicTemplate(JSON.stringify({ format: "drix-studio-graphic-template", version: 1, template })), template);
});

test("live graphic package validation rejects unsafe or unsupported data", () => {
  assert.equal(validateLiveGraphicTemplate({ ...template, accent: "url(javascript:alert(1))" }), false);
  assert.equal(validateLiveGraphicTemplate({ ...template, animation: "spin-forever" }), false);
  assert.equal(validateLiveGraphicTemplate({ ...template, logoDataUrl: "data:image/svg+xml,<svg/>" }), false);
  assert.throws(() => parseLiveGraphicTemplate("x".repeat(1_200_001)), /1.2 MB/);
  assert.throws(() => parseLiveGraphicTemplate(JSON.stringify({ ...template, titleScale: 999 })), /not a supported/);
});

test("live graphic draw lifecycle includes the exit animation window", () => {
  const calls: string[] = [];
  const context = {
    save: () => calls.push("save"),
    restore: () => calls.push("restore"),
    translate: () => {},
    scale: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    rect: () => {},
    clip: () => {},
    moveTo: () => {},
    lineTo: () => {},
    stroke: () => {},
    fill: () => {},
    arc: () => {},
    fillText: () => {},
    measureText: () => ({ width: 20 }),
    set globalAlpha(_value: number) {},
    set fillStyle(_value: string) {},
    set strokeStyle(_value: string) {},
    set lineWidth(_value: number) {},
    set font(_value: string) {},
    set textAlign(_value: CanvasTextAlign) {},
    set textBaseline(_value: CanvasTextBaseline) {}
  } as unknown as CanvasRenderingContext2D;
  const active: LiveGraphicCommand = { active: true, template, changedAt: 1_000 };
  assert.equal(drawLiveGraphicTemplate(context, active, 1920, 1080, 1_100), true);
  assert.ok(calls.includes("save"));
  const exiting: LiveGraphicCommand = { active: false, template, changedAt: 2_000 };
  assert.equal(drawLiveGraphicTemplate(context, exiting, 1920, 1080, 2_100), true);
  assert.equal(drawLiveGraphicTemplate(context, exiting, 1920, 1080, 2_700), false);
  assert.ok(calls.includes("save"));
  assert.ok(calls.includes("restore"));
});
