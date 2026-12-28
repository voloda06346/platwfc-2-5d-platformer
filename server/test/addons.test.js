import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateAddon } from "../addons.js";

const superSpeedMod = JSON.parse(
  await readFile(new URL("../../workshop-examples/super-speed-mode.json", import.meta.url), "utf8")
);

test("accepts the Super Speed JSON workshop mod", () => {
  const addon = validateAddon(superSpeedMod);
  assert.equal(addon.type, "movement");
  assert.equal(addon.speedMultiplier, 2.2);
  assert.equal(addon.sprintMultiplier, 2.6);
  assert.equal(addon.accelerationMultiplier, 1.9);
});

test("rejects movement multipliers above the safe limit", () => {
  assert.throws(
    () => validateAddon({ ...superSpeedMod, sprintMultiplier: 4.01 }),
    /sprintMultiplier/
  );
});

test("rejects non-numeric movement values", () => {
  assert.throws(
    () => validateAddon({ ...superSpeedMod, speedMultiplier: "very fast" }),
    /speedMultiplier/
  );
});

test("does not copy executable or unknown fields into a movement add-on", () => {
  const addon = validateAddon({ ...superSpeedMod, script: "alert(1)", extra: { arbitrary: true } });
  assert.equal(Object.hasOwn(addon, "script"), false);
  assert.equal(Object.hasOwn(addon, "extra"), false);
});
