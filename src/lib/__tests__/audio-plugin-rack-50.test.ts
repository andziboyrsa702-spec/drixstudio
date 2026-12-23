import test from "node:test";
import assert from "node:assert/strict";
import {
  AUDIO_PLUGIN_CATEGORIES,
  DRIX_PLUGIN_CATALOG_50,
  PLUGIN_BY_ID,
  PLUGIN_CHAIN_PRESETS,
  createPluginSlot
} from "../audio-plugin-rack-50.ts";

test("DRIX_PLUGIN_CATALOG_50 exposes exactly 50 unique, valid plugins across all 8 categories", () => {
  assert.equal(DRIX_PLUGIN_CATALOG_50.length, 50);

  const ids = new Set<string>();
  const names = new Set<string>();
  const categories = new Set<string>();

  for (const plugin of DRIX_PLUGIN_CATALOG_50) {
    assert.ok(!ids.has(plugin.id), `Duplicate plugin id: ${plugin.id}`);
    assert.ok(!names.has(plugin.name), `Duplicate plugin name: ${plugin.name}`);
    ids.add(plugin.id);
    names.add(plugin.name);
    categories.add(plugin.category);

    assert.equal(plugin.params.length, 3, `Plugin ${plugin.id} must define 3 parameters`);
    const [p1, p2, p3] = plugin.params;
    assert.ok(p1.min < p1.max && p2.min < p2.max && p3.min < p3.max, `Invalid range on ${plugin.id}`);
    assert.ok(plugin.defaults.p1 >= p1.min && plugin.defaults.p1 <= p1.max, `Default p1 out of range on ${plugin.id}`);
    assert.ok(plugin.defaults.p2 >= p2.min && plugin.defaults.p2 <= p2.max, `Default p2 out of range on ${plugin.id}`);
    assert.ok(plugin.defaults.p3 >= p3.min && plugin.defaults.p3 <= p3.max, `Default p3 out of range on ${plugin.id}`);
    assert.ok(plugin.defaults.mix >= 0 && plugin.defaults.mix <= 1, `Default mix out of range on ${plugin.id}`);
    assert.ok(plugin.presets.length >= 1, `Plugin ${plugin.id} must include at least 1 factory preset`);
  }

  for (const cat of AUDIO_PLUGIN_CATEGORIES) {
    assert.ok(categories.has(cat), `Missing category: ${cat}`);
  }
});

test("all plugin chain presets reference real catalog plugins and createPluginSlot initializes cleanly", () => {
  assert.ok(PLUGIN_CHAIN_PRESETS.length >= 5);
  for (const chain of PLUGIN_CHAIN_PRESETS) {
    assert.ok(chain.slots.length >= 2);
    for (const s of chain.slots) {
      assert.ok(PLUGIN_BY_ID.has(s.pluginId), `Preset ${chain.id} references unknown plugin ${s.pluginId}`);
    }
  }

  const slot = createPluginSlot("fetpunch-76");
  assert.equal(slot.pluginId, "fetpunch-76");
  assert.equal(slot.enabled, true);
  assert.equal(slot.mix, 1);
});
