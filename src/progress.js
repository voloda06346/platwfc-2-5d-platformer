const STORAGE_KEY = "platwfc-progress-v1";
const DEFAULT_DATA = Object.freeze({
  coins: 0,
  bestCoins: 0,
  achievements: []
});

export class ProgressStore extends EventTarget {
  constructor(storage) {
    super();
    this.storage = storage === undefined ? this.getStorage() : storage;
    this.data = this.load();
  }

  getStorage() {
    try {
      return globalThis.localStorage;
    } catch {
      return null;
    }
  }

  load() {
    try {
      const raw = this.storage?.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_DATA, achievements: [] };
      const parsed = JSON.parse(raw);
      return {
        coins: this.number(parsed.coins),
        bestCoins: this.number(parsed.bestCoins),
        achievements: Array.isArray(parsed.achievements)
          ? [...new Set(parsed.achievements.filter(value => typeof value === "string"))].slice(0, 64)
          : []
      };
    } catch {
      return { ...DEFAULT_DATA, achievements: [] };
    }
  }

  number(value) {
    return Number.isSafeInteger(value) && value >= 0 ? Math.min(value, 1000000) : 0;
  }

  save() {
    try {
      this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Private browsing or storage quota must never interrupt gameplay.
    }
  }

  addCoin() {
    this.data.coins = Math.min(this.data.coins + 1, 1000000);
    this.data.bestCoins = Math.max(this.data.bestCoins, this.data.coins);
    const unlocked = [];
    for (const milestone of [1, 5, 10, 25, 50, 100]) {
      const id = `coin-${milestone}`;
      if (this.data.coins >= milestone && !this.data.achievements.includes(id)) {
        this.data.achievements.push(id);
        unlocked.push(id);
      }
    }
    this.save();
    this.dispatchEvent(new CustomEvent("progress", {
      detail: { ...this.snapshot(), unlocked }
    }));
    return this.snapshot();
  }

  resetSession() {
    this.data.coins = 0;
    this.save();
    this.dispatchEvent(new CustomEvent("progress", {
      detail: { ...this.snapshot(), unlocked: [] }
    }));
  }

  snapshot() {
    return {
      coins: this.data.coins,
      bestCoins: this.data.bestCoins,
      achievements: [...this.data.achievements]
    };
  }
}

export const ACHIEVEMENT_LABELS = Object.freeze({
  "coin-1": "First Star",
  "coin-5": "Sky Explorer",
  "coin-10": "Coin Collector",
  "coin-25": "Cloud Runner",
  "coin-50": "Golden Route",
  "coin-100": "PLATWFC Legend"
});
