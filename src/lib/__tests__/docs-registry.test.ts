import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CAPABILITY_REGISTER,
  DOC_SECTIONS,
  RELEASE_NOTES,
  searchDocumentation,
  TROUBLESHOOTING_ARTICLES,
} from "../docs-registry.ts";

test("all 24 documentation sections and 26 troubleshooting articles exist", () => {
  assert.equal(DOC_SECTIONS.length, 24);
  assert.equal(new Set(DOC_SECTIONS.map(s => s.id)).size, 24);
  assert.equal(TROUBLESHOOTING_ARTICLES.length, 26);
  assert.ok(CAPABILITY_REGISTER.length >= 15);
  assert.ok(RELEASE_NOTES.length >= 3);
});

test("capability register uses only the 5 permitted status labels", () => {
  const allowed = new Set([
    "Available and verified",
    "Available with limitations",
    "Requires external configuration",
    "Under development",
    "Unavailable",
  ]);
  for (const entry of CAPABILITY_REGISTER) {
    assert.ok(allowed.has(entry.status), `Invalid status: ${entry.status}`);
  }
});

test("searchDocumentation returns matching sections, capabilities and troubleshooting entries", () => {
  const hit = searchDocumentation("indexeddb");
  assert.ok(hit.troubleshooting.some(t => t.id === "ts-rec-recovery"));
  const zar = searchDocumentation("zar");
  assert.ok(zar.capabilities.some(c => c.id === "cap-billing-zar"));
});
