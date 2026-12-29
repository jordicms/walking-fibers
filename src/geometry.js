import * as T from 'three'
import city from '../data/casco.json' with { type: 'json' }
import binary from '../data/iglesia.bin'
import { seeded } from './paving.js'
import { look } from './look.js'

const ink = '#292439',
  white = '#ffe3ac',
  dark = '#51384e',
  glass = '#356071'
const facades = ['#f0a462', '#ffc98d', '#ef8064', '#ffdeae', '#f5b27b', '#f2d394', '#80b9b1']
const awnings = ['#ec4155', '#227979', '#e9942b', '#bf3451', '#256883']
const roofs = ['#c05442', '#dc7345', '#d98257', '#a84c42', '#cd5e44']
// All opaque faces of a building share one draw call. Three flat tones per material.
export class Batch {
  pos = []
  col = []
  // Set while painting a window with someone at home. Only the night look reads it.
  lit = false
  tri(c, a, b, d, shade = 1) {
    this.pos.push(...a, ...b, ...d)
    const tone = look.tint(c, shade, this.lit)
    for (let i = 0; i < 3; i++) this.col.push(...tone)
  }
  quad(c, a, b, d, e, shade = 1) {
    this.tri(c, a, b, d, shade)
    this.tri(c, d, e, a, shade)
  }
  // Oriented block with its long side along (u,v).
  box(c, x, y, z, w, h, d, u = 1, v = 0) {
    const base = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => [x + (u * w * i - v * d * j) / 2, y, z + (v * w * i + u * d * j) / 2])
    const top = base.map(([a, , b]) => [a, y + h, b])
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4
      this.quad(c, base[i], base[n], top[n], top[i], [0.58, 0.48, 0.72, 0.91][i])
    }
    this.quad(c, ...top)
  }
  mesh() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
    return model(geo)
  }
}

function model(geo, material = look.solid) {
  const mesh = new T.Mesh(geo, material)
  mesh.castShadow = mesh.receiveShadow = !!look.shadows
  return mesh
}

export function building({ p, h, holes = [], fronts, shops = [], civic, blank = [] }, id) {
  const rand = seeded(id * 57),
    home = seeded(id * 91 + 7)
  const batch = new Batch()
  const palette = {
    theatre: ['#eee0c6', '#c99b77'],
    townHall: ['#d8a868', '#c07d5a'],
    moll: ['#dc8e62', '#c06649'],
    station: ['#c26648', '#968079'],
  }
  const [tone, roof] = palette[civic] ?? [facades[id % facades.length], roofs[id % roofs.length]]
  const point = ([x, z]) => new T.Vector2(x, z)
  const tris = T.ShapeUtils.triangulateShape(
    p.map(point),
    holes.map((loop) => loop.map(point)),
  )
  const vertices = [...p, ...holes.flat()].map(([x, z]) => [x, h, z])
  for (const [a, b, c] of tris) batch.tri(roof, vertices[a], vertices[b], vertices[c])
  for (const loop of [p, ...holes]) {
    const sign = T.ShapeUtils.isClockWise(loop.map(point)) ? -1 : 1
    for (let i = 0; i < loop.length; i++) {
      const [x, z] = loop[i],
        [x2, z2] = loop[(i + 1) % loop.length]
      const len = Math.hypot(x2 - x, z2 - z)
      if (len < 0.02) continue
      const u = (x2 - x) / len,
        v = (z2 - z) / len
      const nx = v * sign,
        nz = -u * sign
      const shade = nx < -0.38 ? 0.96 : nx > 0.36 ? 0.54 : 0.77
      function pt(offset, y, d = 0) {
        return [x + u * offset + nx * d, y, z + v * offset + nz * d]
      }
      function band(c, offset, w, y, dy, depth, d = 0.01) {
        batch.box(c, ...pt(offset, y, d), w, dy, depth, u, v)
      }
      function paint(c, offset, w, y, dy, d) {
        const l = offset - w / 2,
          r = offset + w / 2
        batch.quad(c, pt(l, y, d), pt(r, y, d), pt(r, y + dy, d), pt(l, y + dy, d), shade)
      }
      paint(tone, len / 2, len, 0, h, 0)
      if (civic) continue
      band(ink, len / 2, len + 0.04, h - 0.19, 0.28, 0.19)
      band(white, len / 2, len + 0.05, h + 0.085, 0.13, 0.16)
      if (loop !== p || len < 1.3 || blank.includes(i)) continue
      paint(dark, len / 2, len, 0.02, 0.4, 0.019)
      paint(ink, 0.05, 0.1, 0, h, 0.024)
      if (!fronts.includes(i) && len < 4) continue
      const floors = Math.max(1, Math.round(h / 3.3)),
        n = Math.max(1, Math.round(len / 3.6))
      const awning = awnings[(i + id) % awnings.length]
      const fitted = shops.some((shop) => shop.edge === i)
      const shop = !fitted && fronts.includes(i) && len > 2.6
      for (let j = 0; j < n; j++) {
        const a = (len * (j + 0.5)) / n,
          w = Math.min((len / n) * 0.7, 2.4)
        const fh = h / floors
        batch.lit = home() < 0.42
        if (!fitted) {
          paint(ink, a, w + 0.22, 0, fh * 0.79, 0.04)
          paint(glass, a, w - 0.07, 0.1, fh * 0.69, 0.06)
          paint('#65a8a4', a - w * 0.22, w * 0.33, 0.56, fh * 0.5, 0.07)
          paint(ink, a, 0.075, 0.09, fh * 0.71, 0.08)
          paint('#fbb155', a, w * 0.93, fh * 0.66, 0.12, 0.08)
        }
        batch.lit = false
        if (shop) {
          const y = fh * 0.77
          for (let k = 0; k < 8; k++) {
            const l = a + (k / 8 - 0.5) * (w + 0.51),
              r = l + (w + 0.51) / 8
            const stripe = k % 3 ? awning : white
            batch.quad(stripe, pt(l, y + 0.28), pt(r, y + 0.28), pt(r, y - 0.08, 0.94), pt(l, y - 0.08, 0.94))
            batch.quad(
              stripe,
              pt(l, y - 0.08, 0.94),
              pt(r, y - 0.08, 0.94),
              pt(r, y - 0.34, 0.94),
              pt(l, y - 0.34, 0.94),
              0.65,
            )
          }
          band(ink, a, w + 0.54, y - 0.39, 0.06, 0.09, 0.94)
        }
        for (let f = 1; f < floors; f++) {
          const y = fh * f + 0.4,
            l = w * 0.78
          batch.lit = home() < 0.34
          paint(white, a, l + 0.27, y - 0.05, fh * 0.73, 0.024)
          paint(ink, a, l, y, fh * 0.67, 0.04)
          paint(glass, a, l * 0.81, y + 0.12, fh * 0.55, 0.06)
          paint('#7ebeba', a - l * 0.22, l * 0.32, y + 0.19, fh * 0.44, 0.07)
          paint(dark, a, 0.072, y + 0.07, fh * 0.56, 0.08)
          batch.lit = false
          band(white, a, l + 0.24, y - 0.2, 0.19, 0.53, 0.2)
          if ((id + i) % 2 === 0) {
            band(ink, a, l + 0.17, y + 0.52, 0.075, 0.09, 0.43)
            for (let k = -2; k <= 2; k++) paint(ink, a + k * l * 0.24, 0.046, y, 0.52, 0.43)
          }
        }
      }
    }
  }
  if (civic) return batch.mesh()
  // Clip tile seams and the occasional skylight to the real roof triangulation.
  let biggest = 0,
    vent
  for (const tri of tris) {
    const [a, b, c] = tri.map((i) => vertices[i])
    const area = Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]))
    if (area > biggest) {
      biggest = area
      vent = [(a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3]
    }
    const from = Math.min(a[2], b[2], c[2]),
      to = Math.max(a[2], b[2], c[2])
    for (let z = Math.ceil(from / 0.47) * 0.47; z < to; z += 0.47) {
      const cross = []
      for (const [l, r] of [
        [a, b],
        [b, c],
        [c, a],
      ])
        if (l[2] > z !== r[2] > z) cross.push(l[0] + ((r[0] - l[0]) * (z - l[2])) / (r[2] - l[2]))
      if (cross.length !== 2) continue
      const [x, u] = cross
      batch.quad(
        '#a84d42',
        [x, h + 0.01, z],
        [u, h + 0.01, z],
        [u, h + 0.01, z + 0.049],
        [x, h + 0.01, z + 0.049],
      )
    }
  }
  if (biggest > 17 && rand() < 0.72) {
    const [x, z] = vent
    batch.box(dark, x, h + 0.02, z, 1.52, 0.11, 1.15)
    batch.box('#f5ae76', x, h + 0.13, z, 1.36, 0.71, 1.03)
    batch.box(white, x, h + 0.84, z, 1.57, 0.14, 1.25)
    batch.box(ink, x, h + 0.98, z, 0.95, 0.05, 0.7)
  }
  return batch.mesh()
}

export function church() {
  const { x, z, count } = city.church
  const dv = new DataView(binary.buffer, binary.byteOffset, binary.length)
  const position = [],
    color = [],
    index = []
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 3; j++) position.push(dv.getInt16(i * 9 + j * 2, true) / 100)
    color.push(
      ...new T.Color()
        .setRGB(...[6, 7, 8].map((k) => dv.getUint8(i * 9 + k) / 255), T.SRGBColorSpace)
        .toArray(),
    )
  }
  for (let i = count * 9; i < dv.byteLength; i += 2) index.push(dv.getUint16(i, true))
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const normal = geo.attributes.normal,
    c = geo.attributes.color
  for (let i = 0; i < count && !look.shadows; i++) {
    const dot = normal.getY(i) * 0.78 - normal.getX(i) * 0.54 - normal.getZ(i) * 0.25
    const light = dot > 0.6 ? 1 : dot > 0.1 ? 0.77 : 0.43
    c.setXYZ(i, c.getX(i) * light, c.getY(i) * light, c.getZ(i) * (0.74 * light + 0.26))
  }
  look.church?.(c)
  const mesh = model(geo, look.smooth)
  mesh.position.set(x, 0, z)
  return mesh
}

export function tree(x, z, r, isPalm) {
  if (look.tree) return look.tree(x, z, r, isPalm)
  const b = new Batch(),
    random = seeded(Math.floor(x * z))
  const h = isPalm ? 4.7 : 3.1
  b.box(dark, x, 0, z, 0.34, h, 0.36)
  b.box('#b77448', x - 0.09, 0, z + 0.11, 0.2, h, 0.21)
  const n = isPalm ? 13 : 10
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n,
      u = Math.cos(a),
      v = Math.sin(a)
    const w = isPalm ? 2.45 : Math.min(2.4, r || 1.7)
    const leaf = (d, y, t = 0) => [x + w * (d * u - t * v), h + y, z + w * (d * v + t * u)]
    const tint = i % 2 ? '#54ad79' : '#479274'
    if (isPalm) {
      const y = random() * 0.91
      const stem = leaf(0, 0),
        tip = leaf(0.94 + random() * 0.23, -0.52 + y)
      const mid = leaf(0.55, 0.65 + y),
        left = leaf(0.52, 0.3 + y, -0.165),
        right = leaf(0.52, 0.29 + y, 0.165)
      b.tri('#1e4950', stem, left, mid)
      b.tri(tint, stem, mid, right)
      b.tri('#22645b', mid, left, tip)
      b.tri(i % 3 ? '#70ba74' : '#b8ca57', mid, right, tip)
    } else {
      const blob = new T.DodecahedronGeometry(w * (0.48 + random() * 0.23)).translate(
        ...leaf(0.41, random() - 0.6),
      )
      const pos = blob.attributes.position,
        norm = blob.attributes.normal
      const p = (j) => [pos.getX(j), pos.getY(j), pos.getZ(j)]
      for (let j = 0; j < pos.count; j += 3) {
        const light = norm.getY(j) - norm.getX(j) * 0.68
        b.tri(
          light > 0.82 ? '#adbf65' : light > 0.42 ? '#75aa63' : light > -0.2 ? '#3b8564' : '#245264',
          p(j),
          p(j + 1),
          p(j + 2),
        )
      }
      blob.dispose()
    }
  }
  const mesh = b.mesh()
  if (look.leaves) mesh.material = look.leaves
  return mesh
}

export function plazaFurniture() {
  const b = new Batch()
  for (const [x, z, a] of [...city.plaza.benches, ...city.plaza.ladrillo]) {
    const u = Math.cos(a),
      v = -Math.sin(a)
    b.box(dark, x, 0, z, 2, 0.56, 0.63, u, v)
    for (let i = -1; i <= 1; i++)
      b.box('#ffb15e', x - i * 0.22 * v, 0.56, z + i * 0.22 * u, 2.1, 0.07, 0.17, u, v)
  }
  for (const [x, z] of city.plaza.lamps) {
    b.box(ink, x, 0, z, 0.13, 3.8, 0.13)
    b.box(ink, x, 3.8, z, 0.43, 0.13, 0.43)
    b.box('#fff19c', x, 3.93, z, 0.36, 0.51, 0.36)
    b.box(dark, x, 4.44, z, 0.52, 0.11, 0.52)
  }
  // Strings of party flags across the square. The stage camera sees the last one end on.
  for (const [x, z, len, angle] of [
    [-932, -261, 27, 0.16],
    [-931, -234, 28, 0.32],
    [-981, -248, 20, -0.26],
    [-868, -173, 21, -0.19],
  ].slice(0, look.bunting)) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    b.box(dark, x + (c * len) / 2, 4.61, z + (s * len) / 2, len, 0.048, 0.045, c, s)
    for (let i = 0; i < len - 1; i++) {
      const point = (d, y) => [x + (i + d) * c, y, z + (i + d) * s]
      b.tri(
        ['#ec3557', '#ffdf57', '#27b4aa', '#ff844a'][i % 4],
        point(0, 4.61),
        point(0.8, 4.61),
        point(0.28, 3.66),
      )
    }
  }
  return b.mesh()
}
