import test from "node:test";
import assert from "node:assert/strict";
import { AdaptiveQualityController } from "../../src/performance.js";

test("reduces render scale after sustained slow frames", () => {
  const changes = [];
  const quality = new AdaptiveQualityController(scale => changes.push(scale), { sampleSize: 30 });
  for (let window = 0; window < 60; window += 1) quality.sample(0.04);
  assert.equal(quality.scale, 0.9);
  assert.deepEqual(changes, [0.9]);
});

test("raises render scale cautiously after sustained fast frames", () => {
  const quality = new AdaptiveQualityController(() => {}, { sampleSize: 30 });
  for (let frame = 0; frame < 120; frame += 1) quality.sample(0.01);
  assert.equal(quality.scale, 1.05);
});

test("ignores invalid frame samples", () => {
  const quality = new AdaptiveQualityController();
  quality.sample(0);
  quality.sample(-1);
  quality.sample(Number.NaN);
  assert.equal(quality.samples, 0);
  assert.equal(quality.scale, 1);
});
