import test from "node:test";
import assert from "node:assert/strict";
import { ProgressStore } from "../../src/progress.js";

function storage(seed = null) {
  let value = seed;
  return {
    getItem() { return value; },
    setItem(_key, next) { value = next; }
  };
}

test("progress event reports the newly unlocked milestone", () => {
  const store = new ProgressStore(storage());
  let detail;
  store.addEventListener("progress", event => { detail = event.detail; });
  store.addCoin();
  assert.equal(detail.coins, 1);
  assert.deepEqual(detail.unlocked, ["coin-1"]);
});

test("repeated coins do not unlock the same achievement twice", () => {
  const store = new ProgressStore(storage());
  const unlocks = [];
  store.addEventListener("progress", event => unlocks.push(...event.detail.unlocked));
  for (let index = 0; index < 3; index += 1) store.addCoin();
  assert.deepEqual(unlocks, ["coin-1"]);
});

test("resetSession clears current coins but preserves best score and achievements", () => {
  const store = new ProgressStore(storage());
  for (let index = 0; index < 5; index += 1) store.addCoin();
  store.resetSession();
  assert.deepEqual(store.snapshot(), {
    coins: 0,
    bestCoins: 5,
    achievements: ["coin-1", "coin-5"]
  });
});

test("coin count is capped at the safe application limit", () => {
  const store = new ProgressStore(storage('{"coins":1000000,"bestCoins":1000000,"achievements":[]}'));
  assert.equal(store.addCoin().coins, 1000000);
  assert.equal(store.snapshot().bestCoins, 1000000);
});
