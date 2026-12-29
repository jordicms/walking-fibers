// The same switches drive real play and the comparison. A lower resolution
// changes the pixel grid, never the camera's field of view or the simulation.
export const hd = { name: 'HD', coarse: false, reflections: true }
export const light = { name: 'Ligero', coarse: false, reflections: false }
export const economy = { name: 'Ahorro', coarse: true, reflections: false }

// Use the browser's animation timestamps during play. A steady 30 Hz cadence
// (33–34 ms in Safari) is fine, even if the cost of drawing individual frames varies.
export class AdaptiveQuality {
  constructor(lightMode) {
    this.reset(lightMode)
  }
  reset(lightMode) {
    this.preferred = lightMode ? light : hd
    this.current = this.preferred
    this.cut()
  }
  cut() {
    this.frames = this.late = this.elapsed = this.fastWindows = 0
  }
  sample(ms) {
    if (ms <= 0) return
    this.frames++
    if (ms >= 38) this.late++
    // A single long stall (e.g. loading a new street) cannot decide the quality.
    this.elapsed += Math.min(250, ms)
    if (this.elapsed < 1500) return
    if (this.late >= Math.max(3, this.frames * 0.1)) {
      this.current = this.current === hd ? light : economy
      this.fastWindows = 0
    } else if (this.elapsed / this.frames < 22 && this.late <= 1) {
      // Only try to restore detail after six seconds with headroom.
      if (++this.fastWindows >= 4) {
        this.current = this.current === economy ? light : this.preferred
        this.fastWindows = 0
      }
    } else this.fastWindows = 0
    this.frames = this.late = this.elapsed = 0
  }
}
