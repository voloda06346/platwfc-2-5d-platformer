import test from "node:test";
import assert from "node:assert/strict";
import { SettingsStore, QUALITY_PRESETS } from "../../src/settings.js";

function memoryStorage(seed = null) {
  let value = seed;
  return {
    getItem() { return value; },
    setItem(_key, next) { value = next; },
    snapshot() { return value; }
  };
}

test("uses safe defaults and persists settings", () => {
  const storage = memoryStorage();
  const settings = new SettingsStore(storage);
  assert.deepEqual(settings.snapshot(), { quality: "auto", showFps: false, shadows: true });
  settings.update({ quality: "high", showFps: true, shadows: false });
  const restored = new SettingsStore(storage);
  assert.deepEqual(restored.snapshot(), { quality: "high", showFps: true, shadows: false });
});

test("rejects unknown quality presets and malformed storage", () => {
  const settings = new SettingsStore(memoryStorage('{"quality":"ultra","showFps":"yes","shadows":null}'));
  assert.deepEqual(settings.snapshot(), { quality: "auto", showFps: false, shadows: true });
  settings.update({ quality: "ultra" });
  assert.equal(settings.snapshot().quality, "auto");
});

test("quality presets stay within safe render scales", () => {
  for (const preset of Object.values(QUALITY_PRESETS)) {
    assert.ok(preset.pixelRatio >= 0.65 && preset.pixelRatio <= 1.25);
    assert.equal(typeof preset.shadows, "boolean");
  }
});

test("storage errors never break settings updates", () => {
  const storage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("quota"); } };
  const settings = new SettingsStore(storage);
  assert.equal(settings.update({ showFps: true }).showFps, true);
});
