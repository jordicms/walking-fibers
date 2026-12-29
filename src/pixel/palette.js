import * as T from 'three'

// 54 inks for the whole game. The city is reduced to them on the graphics card, the sprites use them directly.
export const inks = (
  '0b0a1a 15132b 1f1c3f 2b2a57 3a3c73 50588f 6f7fb0 97a9cc c6d3e3 ' +
  '2a1226 451a33 6b2439 96343b c14e3b e27540 f5a34a fdcf6b fff0a8 fffbe6 ' +
  '2b1c30 3a2432 5b3a3f 84564b ad7a5c d3a578 efcf9f ' +
  '0f2a33 17463f 26694a 479450 86bf5a cfe57f ' +
  '0e3a55 146a82 1fa5a5 5fe0c6 c5ffe6 ' +
  '321643 4a1d56 7d2a76 b83a86 ec5a8f ff9db0 ' +
  '241f4a 34285e 4b3a78 6b5596 9a84b8 ' +
  'ff3b4e e8a070 ffc896 1d2f63 2c56a0 4f8fd6'
)
  .split(' ')
  .map((c) => '#' + c)

const lab = (r, g, b) => {
  // OKLab: the nearest ink is the one that looks nearest.
  const f = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  ;[r, g, b] = [f(r), f(g), f(b)]
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b),
    m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b),
    s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b)
  return [
    0.2105 * l + 0.7936 * m - 0.0041 * s,
    1.978 * l - 2.4286 * m + 0.4506 * s,
    0.0259 * l + 0.7828 * m - 0.8087 * s,
  ]
}
const linear = new Map()
export function rgb(c) {
  if (!linear.has(c)) linear.set(c, new T.Color(c).toArray())
  return linear.get(c)
}
export const bytes = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const table = inks.map((c) => lab(...bytes(c).map((v) => v / 255)))
// Pale pink is kept for the sprites: on the pavement it breaks the light of the lamps.
const skip = inks.indexOf('#ff9db0')
export function nearest(r, g, b) {
  const [l, a, k] = lab(r, g, b)
  let best = 0,
    d = Infinity
  for (let i = 0; i < table.length; i++) {
    if (i === skip) continue
    const [x, y, z] = table[i]
    const e = (l - x) ** 2 + 1.7 * ((a - y) ** 2 + (k - z) ** 2)
    if (e < d) {
      d = e
      best = i
    }
  }
  return inks[best]
}
// The way from any colour to those inks, without steps: the table of nearest inks, blurred.
let cube
export function inkCube() {
  if (cube) return cube
  const n = 32
  let data = new Float32Array(n * n * n * 4)
  for (let b = 0, i = 0; b < n; b++)
    for (let g = 0; g < n; g++)
      for (let r = 0; r < n; r++, i += 4)
        data.set([...bytes(nearest((r + 0.5) / n, (g + 0.5) / n, (b + 0.5) / n)), 255], i)
  const reach = 3
  for (const step of [4, 4 * n, 4 * n * n, 4, 4 * n, 4 * n * n]) {
    const soft = new Float32Array(data.length)
    for (let i = 0; i < data.length; i += 4) {
      const at = ((i / step) % n) | 0
      let sum = 0
      for (let k = -reach; k <= reach; k++) {
        if (at + k < 0 || at + k >= n) continue
        sum++
        for (let j = 0; j < 3; j++) soft[i + j] += data[i + k * step + j]
      }
      for (let j = 0; j < 3; j++) soft[i + j] /= sum
      soft[i + 3] = 255
    }
    data = soft
  }
  cube = new T.Data3DTexture(new Uint8Array(data), n, n, n)
  cube.minFilter = cube.magFilter = T.LinearFilter
  cube.needsUpdate = true
  return cube
}
