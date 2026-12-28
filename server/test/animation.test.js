import test from "node:test";
import assert from "node:assert/strict";
import { createRunPose } from "../../src/animation.js";

test("idle and airborne states do not retain grounded leg swing", () => {
  const idle = createRunPose(0, 1.2, true);
  const airborne = createRunPose(9.4, 1.2, false);
  assert.equal(idle.runBlend, 0);
  assert.equal(airborne.runBlend, 0);
  assert.equal(idle.leftUpperLegX, 0);
  assert.equal(Math.abs(airborne.rightUpperLegX), 0);
  assert.equal(airborne.pelvisY, 0.88);
});

test("left and right legs use opposing stride phases", () => {
  const pose = createRunPose(6.3, Math.PI / 2, true);
  assert.ok(pose.leftUpperLegX > 0.7);
  assert.ok(pose.rightUpperLegX < -0.7);
  assert.ok(pose.leftUpperArmX < pose.rightUpperArmX);
});

test("sprint increases stride, knee lift and elbow drive", () => {
  const run = createRunPose(6.3, 0.8, true);
  const sprint = createRunPose(9.4, 0.8, true);
  assert.ok(sprint.sprintBlend > run.sprintBlend);
  assert.ok(Math.abs(sprint.leftUpperLegX) >= Math.abs(run.leftUpperLegX));
  assert.ok(Math.abs(sprint.leftLowerArmX) > Math.abs(run.leftLowerArmX));
});

test("pose output stays finite and bounded for unusual input", () => {
  const pose = createRunPose(Number.POSITIVE_INFINITY, Number.NaN, true);
  for (const value of Object.values(pose)) assert.ok(Number.isFinite(value));
  assert.equal(pose.runBlend, 0);
});
