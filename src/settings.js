const STORAGE_KEY = "platwfc-settings-v1";
const DEFAULTS = Object.freeze({ quality: "auto", showFps: false, shadows: true });

export class SettingsStore {
  constructor(storage) {
    this.storage = storage === undefined ? this.getStorage() : storage;
    this.data = this.load();
  }

  getStorage() {
    try { return globalThis.localStorage; } catch { return null; }
  }

  load() {
    try {
      const value = JSON.parse(this.storage?.getItem(STORAGE_KEY) || "{}");
      return {
        quality: ["auto", "low", "medium", "high"].includes(value.quality) ? value.quality : DEFAULTS.quality,
        showFps: value.showFps === true,
        shadows: value.shadows !== false
      };
    } catch {
      return { ...DEFAULTS };
    }
  }

  save() {
    try { this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.data)); } catch {}
  }

  update(patch = {}) {
    if (patch.quality !== undefined && ["auto", "low", "medium", "high"].includes(patch.quality)) {
      this.data.quality = patch.quality;
    }
    if (patch.showFps !== undefined) this.data.showFps = Boolean(patch.showFps);
    if (patch.shadows !== undefined) this.data.shadows = Boolean(patch.shadows);
    this.save();
    return this.snapshot();
  }

  snapshot() {
    return { ...this.data };
  }
}

export const QUALITY_PRESETS = Object.freeze({
  low: Object.freeze({ pixelRatio: 0.7, shadows: false }),
  medium: Object.freeze({ pixelRatio: 0.9, shadows: true }),
  high: Object.freeze({ pixelRatio: 1.15, shadows: true }),
  auto: Object.freeze({ pixelRatio: 1, shadows: true })
});
