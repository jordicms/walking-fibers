import * as T from 'three'
import binary from '../../data/atrezo.bin'
import city from '../../data/casco.json' with { type: 'json' }
import { Batch } from '../geometry.js'
import { walkable } from '../navigation.js'
import { seeded } from '../paving.js'
import { posts } from '../pixel/lights.js'

// Props by Quaternius and Kenney (CC0), packed by scripts/atrezo.mjs.
const { buffer, byteOffset } = binary
const long = new DataView(buffer, byteOffset).getUint32(0, true)
const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, byteOffset + 4, long)))
const start = byteOffset + 4 + long
const v = new T.Vector3(),
  colour = new T.Color()
export function prop(b, name, { x, y = 0, z, turn = 0, size = 1 }, paint) {
  const c = Math.cos(turn) * size,
    s = Math.sin(turn) * size
  for (const [mat, plain, n, m, at] of head[name].parts) {
    const data = new Int16Array(buffer.slice(start + at, start + at + (n * 3 + m) * 2))
    const tone = paint?.[mat] ?? paint?.['*'] ?? plain
    const rgb = Array.isArray(tone) ? tone : colour.set(tone).toArray()
    for (let i = n * 3; i < data.length; i++) {
      v.fromArray(data, data[i] * 3).multiplyScalar(0.001)
      b.pos.push(x + v.x * c + v.z * s, y + v.y * size, z - v.x * s + v.z * c)
      b.col.push(...rgb)
    }
  }
}
// A flame that shines by itself: three crossed leaves.
export function flame(b, x, y, z, h, rgb = [6, 2.1, 0.5]) {
  for (let i = 0; i < 3; i++) {
    const a = i * 1.05,
      u = Math.cos(a) * h * 0.24,
      w = Math.sin(a) * h * 0.24
    const low = [x, y, z],
      l = [x - u, y + h * 0.36, z - w],
      r = [x + u, y + h * 0.36, z + w],
      top = [x + u * 0.25, y + h, z + w * 0.25]
    b.pos.push(...low, ...r, ...l, ...l, ...r, ...top)
    for (let k = 0; k < 6; k++) b.col.push(...(k < 3 ? rgb.map((c) => c * 1.25) : rgb))
  }
}

// Spots against the walls where nobody can walk, away from the shop windows.
let walls
function spots() {
  if (walls) return walls
  walls = []
  city.blocks.forEach(({ p, shops = [], church, civic }, id) => {
    if (church || civic) return
    const random = seeded(id * 131 + 17)
    p.forEach(([x, z], edge) => {
      const [u, w] = p[(edge + 1) % p.length],
        d = Math.hypot(u - x, w - z)
      if (d < 4) return
      const [ux, uz] = [(u - x) / d, (w - z) / d]
      for (let t = 1.4 + random() * 4; t < d - 1.4; t += 5 + random() * 6) {
        const [r, q] = [random(), random()]
        const shop = shops.some((s) => s.edge === edge && t > s.lo - 1 && t < s.hi + 1)
        for (const s of [1, -1]) {
          const nx = s * uz,
            nz = -s * ux
          const at = (k) => [x + ux * t + nx * k, z + uz * t + nz * k]
          if (!walkable(...at(1.6)) || walkable(...at(0.3))) continue
          walls.push({ x: x + ux * t, z: z + uz * t, nx, nz, turn: Math.atan2(nx, nz), shop, r, q })
          break
        }
      }
    })
  })
  return walls
}

const item = (x, z, h, make, r = 1.6) => ({
  points: [
    [x - r, z - r],
    [x + r, z + r],
  ],
  h,
  make() {
    const b = new Batch()
    make(b)
    return b.mesh()
  },
})
// `list` holds [name, how often, distance to the wall, paint, extra]. `high` goes above the shop fronts.
export function dressing({ list = [], high, post, often = 1 }) {
  const out = []
  const total = list.reduce((s, [, k]) => s + k, 0)
  for (const s of spots()) {
    if (high && s.q < (high.often ?? 0.5)) {
      const h = high.make(s)
      if (h) out.push(item(s.x + s.nx, s.z + s.nz, 7, h, 2))
    }
    if (s.shop || s.r > often) continue
    let k = (s.r / often) * total
    const pick = list.find(([, w]) => (k -= w) < 0)
    if (!pick) continue
    const [name, , off, paint, extra] = pick
    const x = s.x + s.nx * off,
      z = s.z + s.nz * off
    out.push(
      item(x, z, 3, (b) => {
        prop(b, name, { x, z, turn: s.turn + (s.q - 0.5) * (extra?.spin ?? 0.3), y: extra?.y ?? 0 }, paint)
        extra?.make?.(b, x, z, s)
      }),
    )
  }
  if (post) for (const p of posts) out.push(item(p.x, p.z, 5, (b) => post(b, p)))
  return out
}
// Lights that hang over some of the same spots.
export const wallLights = (pick) => spots().flatMap((s, i) => pick(s, i) ?? [])
export const tone = (c, k = 1) => new T.Color(c).toArray().map((n) => n * k)
export { posts }
