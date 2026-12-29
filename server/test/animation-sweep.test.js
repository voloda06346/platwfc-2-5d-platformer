import test from "node:test";
import assert from "node:assert/strict";
import { createRunPose } from "../../src/animation.js";

test("procedural pose remains finite across a full gait cycle", () => {
  for (let step = 0; step <= 240; step += 1) {
    const phase = (step / 240) * Math.PI * 2;
    const pose = createRunPose(8.5, phase, true);
    for (const [key, value] of Object.entries(pose)) {
      assert.ok(Number.isFinite(value), `${key} must be finite at phase ${phase}`);
    }
  }
});

test("airborne pose disables grounded stride at every speed", () => {
  for (const speed of [0, 1, 6.3, 10, 26, 100]) {
    const pose = createRunPose(speed, 1.4, false);
    assert.equal(pose.runBlend, 0);
    assert.equal(pose.sprintBlend, 0);
    assert.equal(pose.leftUpperLegX, 0);
    assert.equal(pose.rightUpperLegX, 0);
  }
});

test("invalid speed falls back to a safe idle pose", () => {
  for (const speed of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const pose = createRunPose(speed, 0.5, true);
    assert.equal(pose.runBlend, 0);
    assert.equal(pose.sprintBlend, 0);
  }
});
