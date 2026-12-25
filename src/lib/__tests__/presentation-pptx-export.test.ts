import assert from "node:assert/strict";
import test from "node:test";
import {
  extractRotationDeg,
  isSubtleGridGradient,
  parseCssColor,
  pxToPptxPt
} from "../presentation-pptx-export.ts";

test("parseCssColor handles hex, shorthand, 8-digit alpha, rgba, and transparent", () => {
  assert.deepEqual(parseCssColor("#c8102e"), { hex: "C8102E", transparency: 0, isTransparent: false });
  assert.deepEqual(parseCssColor("#fff"), { hex: "FFFFFF", transparency: 0, isTransparent: false });
  assert.deepEqual(parseCssColor("#0002"), { hex: "000000", transparency: 87, isTransparent: false });
  assert.deepEqual(parseCssColor("#19e3c244"), { hex: "19E3C2", transparency: 73, isTransparent: false });
  assert.deepEqual(parseCssColor("rgba(255, 90, 31, 0.5)"), { hex: "FF5A1F", transparency: 50, isTransparent: false });
  assert.equal(parseCssColor("rgba(0, 0, 0, 0)").isTransparent, true);
  assert.equal(parseCssColor("transparent").isTransparent, true);
});

test("pxToPptxPt converts 1280px widescreen reference to exact 960pt scale (0.75pt/px)", () => {
  assert.equal(pxToPptxPt(128), 96); // 10cqw on 1280px = 128px = 96pt = 1.333in
  assert.equal(pxToPptxPt(32), 24);
  assert.equal(pxToPptxPt(4), 7); // clamped min 7pt
  assert.equal(pxToPptxPt(400), 200); // clamped max 200pt
});

test("extractRotationDeg parses inline rotate() and computed matrix()", () => {
  assert.equal(extractRotationDeg("rotate(10deg)", ""), 10);
  assert.equal(extractRotationDeg("rotate(-4deg)", ""), 356);
  // 90 deg matrix(0, 1, -1, 0, 0, 0)
  assert.equal(extractRotationDeg("", "matrix(0, 1, -1, 0, 0, 0)"), 90);
  assert.equal(extractRotationDeg("", "none"), 0);
});

test("isSubtleGridGradient skips repeating 1px grid backgrounds without hiding real gradients", () => {
  assert.equal(isSubtleGridGradient("linear-gradient(90deg,#0002 1px,transparent 1px)"), true);
  assert.equal(isSubtleGridGradient("linear-gradient(#c9a66b,#7d5a32)"), false);
  assert.equal(isSubtleGridGradient("#ff5a1f"), false);
});
