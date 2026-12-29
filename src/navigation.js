import city from '../data/casco.json' with { type: 'json' }
import { footprint } from './locations.js'
export const start = { x: -918.5, z: -248.5 }
export const [west, north, east, south] = city.bounds
const scale = 2,
  width = (east - west) * scale,
  height = (south - north) * scale
const size = width * height
const neighbors = [-width, 1, width, -1]
export const cell = (x, z) => Math.floor((z - north) * scale) * width + Math.floor((x - west) * scale)
export const center = (i) => ({
  x: west + ((i % width) + 0.5) / scale,
  z: north + (Math.floor(i / width) + 0.5) / scale,
})
export const walkable = (x, z) => x > west && x < east && z > north && z < south && ground[cell(x, z)] === 1

// Fill the cadastral polygons (including courtyards) at 50 cm resolution.
// Expand masonry by one cell for shoulders, then remove disconnected courtyards.
function streets() {
  const solid = new Uint8Array(size)
  for (const { p, holes = [] } of [...city.blocks, ...city.cars, footprint]) {
    const rows = p.map((v) => (v[1] - north) * scale)
    for (
      let row = Math.max(0, Math.floor(Math.min(...rows)));
      row < Math.min(height, Math.max(...rows));
      row++
    ) {
      const z = north + (row + 0.5) / scale,
        xs = []
      for (const path of [p, ...holes]) {
        let [x0, z0] = path.at(-1)
        for (const [x1, z1] of path) {
          if (z0 > z !== z1 > z) xs.push((x0 + ((x1 - x0) * (z - z0)) / (z1 - z0) - west) * scale)
          x0 = x1
          z0 = z1
        }
      }
      xs.sort((a, b) => a - b)
      for (let j = 0; j + 1 < xs.length; j += 2) {
        const lo = Math.max(0, Math.floor(xs[j])),
          hi = Math.min(width, Math.ceil(xs[j + 1]))
        if (lo < hi) solid.fill(1, row * width + lo, row * width + hi)
      }
    }
  }
  const open = new Uint8Array(size)
  for (let i = width; i < size - width; i++) {
    if (i % width === 0 || i % width === width - 1 || solid[i]) continue
    if (!solid[i + 1] && !solid[i - 1] && !solid[i + width] && !solid[i - width]) open[i] = 2
  }
  const queue = new Int32Array(size)
  let n = 1
  queue[0] = cell(start.x, start.z)
  if (open[queue[0]] !== 2) throw Error('Salida obstruida')
  open[queue[0]] = 1
  for (let j = 0; j < n; j++) {
    for (const d of neighbors) {
      const k = queue[j] + d
      if (open[k] === 2) {
        open[k] = 1
        queue[n++] = k
      }
    }
  }
  return open
}
const ground = streets()

// Grid traversal visits each crossed cell including the two sides of an
// exact corner. Steering, route simplification, combat and movement agree.
function segmentOpen(x, z, bx, bz) {
  if (!walkable(bx, bz) || !walkable(x, z)) return false
  let i = cell(x, z)
  const end = cell(bx, bz)
  if (i === end) return true
  const dx = (bx - x) * scale,
    dz = (bz - z) * scale
  const sx = Math.sign(dx),
    sz = Math.sign(dz) * width
  const dtX = dx ? 1 / Math.abs(dx) : Infinity,
    dtZ = dz ? 1 / Math.abs(dz) : Infinity
  const fx = ((x - west) * scale) % 1,
    fz = ((z - north) * scale) % 1
  let tx = dx ? (dx > 0 ? 1 - fx : fx) * dtX : Infinity,
    tz = dz ? (dz > 0 ? 1 - fz : fz) * dtZ : Infinity
  while (i !== end) {
    if (i % width === end % width) tx = Infinity
    if (Math.floor(i / width) === Math.floor(end / width)) tz = Infinity
    if (Math.abs(tx - tz) < 1e-8) {
      if (ground[i + sx] !== 1 || ground[i + sz] !== 1) return false
      i += sx + sz
      tx += dtX
      tz += dtZ
    } else if (tx < tz) {
      i += sx
      tx += dtX
    } else {
      i += sz
      tz += dtZ
    }
    if (ground[i] !== 1) return false
  }
  return true
}
export function move(a, dx, dz) {
  if (segmentOpen(a.x, a.z, a.x + dx, a.z + dz)) {
    a.x += dx
    a.z += dz
    return
  }
  // Slide along the unblocked axis. A single step never spans a cell.
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.2)
  for (let k = 0; k < n; k++) {
    if (walkable(a.x + dx / n, a.z)) a.x += dx / n
    if (walkable(a.x, a.z + dz / n)) a.z += dz / n
  }
}
export const clear = (a, b) => segmentOpen(a.x, a.z, b.x, b.z)

// One local breadth-first search for the entire horde. Unreachable zombies
// are recycled. Restrict spawns to entrances that really lead to the player.
export class Flow {
  depths = new Uint16Array(size)
  queue = new Int32Array(size)
  count = 0
  spawns = []
  update(player) {
    const { queue, depths, spawns } = this
    for (let j = 0; j < this.count; j++) depths[queue[j]] = 0
    const base = cell(player.x, player.z)
    queue[0] = base
    depths[base] = 1
    spawns.length = 0
    let n = 1
    for (let i = 0; i < n; i++) {
      const u = queue[i],
        d = depths[u]
      if (d > 90) break
      if (d >= 29 && d < 54) {
        const dx = (u % width) - (base % width),
          dz = Math.round((u - base) / width)
        const r2 = dx * dx + dz * dz
        if (r2 >= 26 * 26 && r2 <= 42 * 42) spawns.push(u)
      }
      for (const step of neighbors) {
        const v = u + step
        if (!depths[v] && ground[v] === 1) {
          depths[v] = d + 1
          queue[n++] = v
        }
      }
    }
    this.count = n
  }
  toward(a, hero) {
    if (clear(a, hero)) return hero
    let i = cell(a.x, a.z)
    if (!this.depths[i]) return null
    let point = center(i)
    for (let k = 0; k < 6 && this.depths[i] > 1; k++) {
      let best = i,
        score = Infinity
      for (const delta of neighbors) {
        const j = i + delta
        if (this.depths[j] === this.depths[i] - 1) {
          const p = center(j),
            s = (p.x - hero.x) ** 2 + (p.z - hero.z) ** 2
          if (s < score) {
            score = s
            best = j
          }
        }
      }
      const next = center(best)
      if (!clear(a, next)) break
      point = next
      i = best
    }
    return point
  }
}

// Grow the reverse search only as far as the player. Keep the frontier for
// wrong turns. Changing objectives reuses the grid and clears only visited cells.
export class Guide {
  queue = []
  dist = new Uint16Array(size)
  constructor(target) {
    this.retarget(target)
  }
  retarget(target) {
    this.target = target
    for (const i of this.queue) this.dist[i] = 0
    const goal = cell(target.x, target.z)
    this.dist[goal] = 1
    this.queue.length = 0
    this.queue.push(goal)
    this.cursor = 0
  }
  path(from) {
    let u = cell(from.x, from.z)
    const { queue, dist } = this
    while (!dist[u] && this.cursor < queue.length) {
      const v = queue[this.cursor++]
      for (const d of neighbors) {
        const j = v + d
        if (ground[j] === 1 && !dist[j]) {
          dist[j] = dist[v] + 1
          queue.push(j)
        }
      }
    }
    if (!this.dist[u]) return []
    const result = [from]
    let last = from
    while (this.dist[u] > 1) {
      let next = u
      for (const d of neighbors)
        if (this.dist[u + d] === this.dist[u] - 1) {
          next = u + d
          break
        }
      const p = center(next)
      if (!clear(last, p)) {
        last = center(u)
        result.push(last)
      }
      u = next
    }
    result.push(this.target)
    return result
  }
}
