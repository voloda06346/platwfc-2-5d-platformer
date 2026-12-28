import test from "node:test";
import assert from "node:assert/strict";
import { ProgressStore } from "../../src/progress.js";

function memoryStorage(seed = null) {
  let value = seed;
  return {
    getItem() { return value; },
    setItem(_key, next) { value = next; },
    snapshot() { return value; }
  };
}

test("starts with an empty profile when storage is empty", () => {
  const store = new ProgressStore(memoryStorage());
  assert.deepEqual(store.snapshot(), { coins: 0, bestCoins: 0, achievements: [] });
});

test("persists coins and unlocks milestones", () => {
  const storage = memoryStorage();
  const store = new ProgressStore(storage);
  for (let index = 0; index < 5; index += 1) store.addCoin();

  const restored = new ProgressStore(storage);
  assert.equal(restored.snapshot().coins, 5);
  assert.equal(restored.snapshot().bestCoins, 5);
  assert.deepEqual(restored.snapshot().achievements, ["coin-1", "coin-5"]);
});

test("ignores malformed or unsafe stored values", () => {
  const storage = memoryStorage('{"coins":-10,"bestCoins":"huge","achievements":[1,"coin-1","coin-1"]}');
  const store = new ProgressStore(storage);
  assert.deepEqual(store.snapshot(), { coins: 0, bestCoins: 0, achievements: ["coin-1"] });
});

test("storage failures do not break coin collection", () => {
  const storage = {
    getItem() { throw new Error("blocked"); },
    setItem() { throw new Error("quota"); }
  };
  const store = new ProgressStore(storage);
  assert.equal(store.addCoin().coins, 1);
});
