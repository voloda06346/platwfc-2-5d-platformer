export class AdaptiveQualityController {
  constructor(onScaleChange = () => {}, {
    initialScale = 1,
    sampleSize = 90,
    slowFrameMs = 23,
    fastFrameMs = 16
  } = {}) {
    this.onScaleChange = onScaleChange;
    this.scale = initialScale;
    this.sampleSize = Math.max(30, Math.min(240, sampleSize));
    this.slowFrameMs = slowFrameMs;
    this.fastFrameMs = fastFrameMs;
    this.samples = 0;
    this.totalFrameMs = 0;
    this.slowWindows = 0;
    this.fastWindows = 0;
  }

  sample(deltaSeconds) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return this.scale;
    this.samples += 1;
    this.totalFrameMs += Math.min(deltaSeconds * 1000, 250);
    if (this.samples < this.sampleSize) return this.scale;

    const average = this.totalFrameMs / this.samples;
    this.samples = 0;
    this.totalFrameMs = 0;

    this.slowWindows = average > this.slowFrameMs ? this.slowWindows + 1 : 0;
    this.fastWindows = average < this.fastFrameMs ? this.fastWindows + 1 : 0;

    let nextScale = this.scale;
    if (this.slowWindows >= 2) {
      nextScale = Math.max(0.65, Math.round((this.scale - 0.1) * 100) / 100);
      this.slowWindows = 0;
      this.fastWindows = 0;
    } else if (this.fastWindows >= 4) {
      nextScale = Math.min(1.25, Math.round((this.scale + 0.05) * 100) / 100);
      this.fastWindows = 0;
      this.slowWindows = 0;
    }

    if (nextScale !== this.scale) {
      this.scale = nextScale;
      this.onScaleChange(this.scale);
    }
    return this.scale;
  }
}
