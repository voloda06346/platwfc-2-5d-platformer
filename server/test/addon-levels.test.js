import test from "node:test";
import assert from "node:assert/strict";
import { validateAddon } from "../addons.js";

const level = {
  id: "floating-garden",
  type: "level",
  name: "Floating Garden",
  platforms: [
    { x: 0, z: 0, width: 8, depth: 8, height: 0, color: "#70d49a" },
    { x: 4, z: -6, width: 4, depth: 4, height: 2, color: "#8bc8ff" }
  ]
};

test("normalizes valid level platform data without changing numeric values", () => {
  const addon = validateAddon(level);
  assert.equal(addon.type, "level");
  assert.equal(addon.platforms.length, 2);
  assert.deepEqual(addon.platforms[1], {
    x: 4, z: -6, width: 4, depth: 4, height: 2, color: "#8bc8ff"
  });
});

test("rejects a level with no platforms or too many platforms", () => {
  assert.throws(() => validateAddon({ ...level, platforms: [] }), /1–24 platforms/);
  assert.throws(() => validateAddon({
    ...level,
    platforms: Array.from({ length: 25 }, () => level.platforms[0])
  }), /1–24 platforms/);
});

test("rejects out-of-range platform dimensions and coordinates", () => {
  for (const patch of [
    { x: 201 },
    { z: -201 },
    { width: 0 },
    { depth: 25 },
    { height: 61 }
  ]) {
    assert.throws(
      () => validateAddon({ ...level, platforms: [{ ...level.platforms[0], ...patch }] }),
      /out of range/
    );
  }
});

test("rejects malformed platform colors", () => {
  assert.throws(
    () => validateAddon({ ...level, platforms: [{ ...level.platforms[0], color: "green" }] }),
    /#RRGGBB/
  );
});

test("rejects array values where a platform object is required", () => {
  assert.throws(
    () => validateAddon({ ...level, platforms: [[]] }),
    /out of range/
  );
});

test("sanitizes display text and applies safe fallbacks", () => {
  const addon = validateAddon({
    id: "safe-labels",
    type: "music",
    name: "<b>Sky\u0000 Jam</b>",
    author: "  Community<> ",
    mood: "arcade"
  });
  assert.equal(addon.name, "bSky Jam/b");
  assert.equal(addon.author, "Community");
});
