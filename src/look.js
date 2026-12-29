import * as T from 'three'

// A look decides how the same city, actors and rules are drawn. The combat never reads it.
// Everything that depends on it goes through the live binding `look`.
const linear = new Map()
export function rgb(c) {
  if (!linear.has(c)) linear.set(c, new T.Color(c).toArray())
  return linear.get(c)
}
const comic = {
  id: 'comic',
  name: 'Cómic',
  tilt: 0.94,
  sky: '#b58d82',
  solid: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  // Three flat tones per material. The shaded sides drift towards blue.
  tint(c, shade) {
    const [r, g, b] = rgb(c)
    return [r * shade, g * shade, b * (0.35 + 0.65 * shade)]
  },
  sheet: (options) => new T.MeshBasicMaterial(options),
  paint: (c) => c,
}
// main.js adds the others. The rules and their tests never load them.
export const looks = { comic }
export let look = comic
export function setLook(id) {
  look = looks[id] ?? comic
}
