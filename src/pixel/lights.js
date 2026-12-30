import * as T from 'three'
import city from '../../data/casco.json' with { type: 'json' }
import { Batch } from '../geometry.js'
import { walkable } from '../navigation.js'

const sodium = new T.Color('#ff9a3c').toArray(),
  shop = new T.Color('#ffd79a').toArray()
// Street lamps every few metres on alternate kerbs, wherever there is room to stand.
export const posts = []
for (const { p, w, kind } of city.roads) {
  if (['footway', 'path', 'steps'].includes(kind)) continue
  let next = 6,
    side = 1
  for (let i = 1; i < p.length; i++) {
    const [x, z] = p[i - 1],
      [u, v] = p[i],
      d = Math.hypot(u - x, v - z)
    for (; next < d; next += 15) {
      side = -side
      const nx = -(v - z) / d,
        nz = (u - x) / d,
        off = side * (w / 2 + 0.35)
      const a = x + ((u - x) * next) / d + nx * off,
        b = z + ((v - z) * next) / d + nz * off
      if (walkable(a, b) && posts.every((q) => Math.hypot(q.x - a, q.z - b) > 9))
        posts.push({ x: a, z: b, nx: -nx * side, nz: -nz * side })
    }
    next -= d
  }
}
export const lamps = [
  ...posts.map(({ x, z, nx, nz }) => ({
    x: x + nx * 0.9,
    y: 4.2,
    z: z + nz * 0.9,
    r: 10.5,
    c: sodium,
    k: 0.98,
  })),
  ...city.plaza.lamps.map(([x, z]) => ({ x, y: 4.1, z, r: 10, c: sodium, k: 0.98 })),
]
for (const { p, shops = [] } of city.blocks)
  for (const { edge, lo, hi, side } of shops) {
    const [x, z] = p[edge],
      [u, v] = p[(edge + 1) % p.length],
      d = Math.hypot(u - x, v - z)
    const t = (lo + Math.min(hi, d)) / 2 / d
    // The outer side of the wall is the one with street in front of it.
    for (const s of [1, -1]) {
      const a = x + (u - x) * t + (s * 1.5 * (v - z)) / d,
        b = z + (v - z) * t - (s * 1.5 * (u - x)) / d
      if (!walkable(a, b)) continue
      lamps.push({ x: a, y: 1.7, z: b, r: 6.5, c: shop, k: 0.7 })
      break
    }
  }

export const furniture = () =>
  posts.map(({ x, z, nx, nz }) => ({
    points: [
      [x - 1.4, z - 1.4],
      [x + 1.4, z + 1.4],
    ],
    h: 5,
    make() {
      const b = new Batch()
      const [u, v] = [nx, nz]
      b.box('#262136', x, 0, z, 0.34, 0.5, 0.34)
      b.box('#262136', x, 0, z, 0.17, 4.6, 0.17)
      b.box('#262136', x + u * 0.5, 4.5, z + v * 0.5, 1.2, 0.14, 0.16, u, v)
      b.box('#262136', x + u * 0.95, 4.3, z + v * 0.95, 0.62, 0.24, 0.5, u, v)
      b.box('#fff19c', x + u * 0.95, 4.14, z + v * 0.95, 0.56, 0.18, 0.46, u, v)
      return b.mesh()
    },
  }))

// Falloff shared by the shader and by the sprites, which have three levels of light.
export function lightAt(list, x, z) {
  let sum = 0
  for (const l of list) {
    const d2 = (l.x - x) ** 2 + (l.z - z) ** 2 + ((l.y ?? 1) * 0.4) ** 2
    const r2 = l.r * l.r
    if (d2 < r2) sum += l.k * (1 - d2 / r2) ** 2
  }
  return sum
}
