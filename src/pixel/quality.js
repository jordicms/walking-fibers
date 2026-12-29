// The same switches drive real play and the comparison. A lower resolution
// changes the pixel grid, never the camera's field of view or the simulation.
export const hd = { name: 'HD', coarse: false, reflections: true }
export const light = { name: 'Ligero', coarse: false, reflections: false }
export const economy = { name: 'Ahorro', coarse: true, reflections: false }
const reduced = { name: 'HD reducido', coarse: true, reflections: true }

export function quality(lightMode, pressure) {
  if (lightMode) return pressure ? economy : light
  return pressure >= 2 ? economy : pressure ? reduced : hd
}
