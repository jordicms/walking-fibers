import * as T from 'three'
import { drumSeat, cafeTables, terraceAngle, seatGap, onPlaza } from './locations.js'
import city from '../data/casco.json' with { type: 'json' }
import { Batch, building } from './geometry.js'
import { look } from './look.js'
import storefronts from '../data/comercios.webp'
import merchants from '../data/mural.webp'
import berries from '../data/rosa.webp'
import extremoduro from '../art/extremoduro.svg'

const { shops, columns, rows, civic, paintings, canopies } = city.streetscape
const ink = '#262136',
  ivory = '#fff0c8'
const textures = {}
let repaint = () => {}
export function loadSigns(changed) {
  repaint = changed
  const loader = new T.TextureLoader(new T.LoadingManager(changed))
  for (const [name, url] of Object.entries({
    shops: storefronts,
    mural: merchants,
    rosa: berries,
    extremoduro,
  })) {
    const tex = loader.load(url)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    if (name === 'extremoduro') {
      textures[name] = look.sheet({ map: tex, transparent: true, depthWrite: false }, 'sign')
      textures[name].color.setScalar(2.35)
    } else textures[name] = look.sheet({ map: tex }, name)
  }
}
// A shop's local X is always to the right as seen from across the street.
function point([x, z, a], u, y, d) {
  return [x + Math.cos(a) * u + Math.sin(a) * d, y, z - Math.sin(a) * u + Math.cos(a) * d]
}
function plate(group, material, pos, a, w, h, tilt = 0, slot) {
  const geo = new T.PlaneGeometry(w, h)
  if (slot !== undefined) {
    const uv = geo.attributes.uv
    for (let i = 0; i < 4; i++)
      uv.setXY(
        i,
        ((slot % columns) + 0.009 + 0.982 * uv.getX(i)) / columns,
        1 - (Math.floor(slot / columns) + 0.015 + 0.97 * (1 - uv.getY(i))) / rows,
      )
  }
  const mesh = new T.Mesh(geo, material)
  mesh.rotation.set(-tilt, a, 0, 'YXZ')
  mesh.position.set(...pos)
  group.add(mesh)
}
function sign(group, text, pos, a, w, h, bg, fg, tilt = 0) {
  const c = document.createElement('canvas')
  c.width = Math.min(768, Math.max(160, Math.ceil(w * 70)))
  c.height = Math.max(42, Math.round((c.width * h) / w))
  const ctx = c.getContext('2d')
  const font = '800 ' + Math.floor(c.height * (bg ? 0.94 : 1.13)) + 'px "Barlow Condensed",sans-serif'
  const paint = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, c.width, c.height)
    if (bg) {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, c.width, c.height)
    }
    ctx.fillStyle = fg
    ctx.font = font
    ctx.textAlign = 'center'
    const metrics = ctx.measureText(text)
    const top = metrics.actualBoundingBoxAscent,
      bottom = metrics.actualBoundingBoxDescent
    // Centre on the painted letters so accents stay inside the sign.
    const scale = Math.min(1, (c.height * 0.88) / (top + bottom))
    ctx.translate(c.width * 0.5, c.height * 0.5)
    ctx.scale(1, scale)
    ctx.fillText(text, 0, (top - bottom) / 2, c.width * 0.92)
  }
  paint()
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  // Nothing else on the page uses this font, so the first signs come before it.
  if (!document.fonts.check(font))
    document.fonts.load(font).then(() => {
      paint()
      map.needsUpdate = true
      repaint()
    })
  plate(group, look.sheet({ map, transparent: !bg, depthWrite: !!bg }, 'sign'), pos, a, w, h, tilt)
}
function beam(batch, frame, color, u, y, d, w, h, depth) {
  batch.box(color, ...point(frame, u, y, d), w, h, depth, Math.cos(frame[2]), -Math.sin(frame[2]))
}

export function streetBuilding(block, id) {
  const blank = [block.mural, block.train].filter((i) => i != null)
  const base = building({ ...block, blank }, id)
  if (block.train != null) {
    const [x, z] = block.p[block.train],
      [u, v] = block.p[block.train + 1]
    const f = [(x + u) / 2, (z + v) / 2, -Math.atan2(z - v, x - u)]
    const t = new Batch()
    // Angelita's chalk wall, walnut shutters and two wrought-iron balconies.
    beam(t, f, '#fff0d6', 0, 0, 0.035, 4.2, 6.39, 0.09)
    beam(t, f, '#c89b85', 0, 0, 0.09, 4.2, 0.54, 0.04)
    beam(t, f, ink, 1.1, 0, 0.13, 1.32, 2.52, 0.1)
    beam(t, f, '#55969c', 1.1, 0.12, 0.19, 1.12, 2.28, 0.055)
    beam(t, f, '#673b30', 1.1, 0.06, 0.22, 1.24, 0.76, 0.06)
    beam(t, f, ivory, 1.48, 1, 0.29, 0.06, 0.48, 0.07)
    beam(t, f, ink, -0.94, 0.63, 0.14, 1.29, 1.79, 0.1)
    beam(t, f, '#487187', -0.94, 0.7, 0.21, 1.12, 1.65, 0.06)
    for (let i = 0; i < 5; i++) beam(t, f, ink, -1.38 + i * 0.22, 0.68, 0.26, 0.038, 1.67, 0.04)
    beam(t, f, ivory, -0.94, 0.57, 0.29, 1.42, 0.12, 0.22)
    for (const [x, w, d] of [
      [1.05, 1.85, 0.61],
      [-0.94, 0.99, 0.23],
    ]) {
      beam(t, f, ink, x, 3.54, 0.12, 1.04, 2.31, 0.1)
      for (let j = 0; j < 6; j++)
        beam(t, f, j % 2 ? '#663c38' : '#895040', x - 0.39 + 0.156 * j, 3.69, 0.2, 0.14, 2.1, 0.05)
      beam(t, f, '#d79869', x, 3.47, 0.16 + d / 2, w + 0.15, 0.14, d + 0.1)
      beam(t, f, ink, x, 4.42, 0.21 + d, w, 0.075, 0.075)
      for (let j = 0; j <= 8; j++) beam(t, f, ink, x + w * (j / 8 - 0.5), 3.61, 0.21 + d, 0.037, 0.81, 0.037)
    }
    beam(t, f, ink, 0, 2.52, 0.41, 4.16, 0.11, 0.86)
    sign(base, 'El Tren de la Costa', point(f, 0, 2.94, 0.49), f[2], 4.14, 0.91, '#fff8df', ink, 0.74)
    base.add(t.mesh())
  }
  if (!block.shops) return base
  const trim = new Batch()
  for (const { edge, side, lo, hi, slot } of block.shops) {
    const [x, z] = block.p[edge],
      [u, v] = block.p[(edge + 1) % block.p.length]
    const len = Math.hypot(u - x, v - z)
    const w = Math.min(len, hi) - lo
    const t = (lo + w / 2) / len
    const a = -Math.atan2(side * (v - z), side * (u - x))
    const frame = [x + (u - x) * t, z + (v - z) * t, a]
    const spec = shops[slot]
    const h = Math.min(block.h - 0.17, 3.04)
    const [back, fg, accent] = spec.colors
    plate(base, textures.shops, point(frame, 0, h * 0.5, 0.087), a, w, h, 0, slot)
    for (const s of [-1, 1]) beam(trim, frame, ink, s * (w / 2 - 0.055), 0, 0.085, 0.11, h, 0.12)
    // Flush with the wall above a valance, or it would hide the top of the letters.
    const deep = w > 2.2 ? 0.12 : 0.43
    beam(trim, frame, ink, 0, h - 0.05, 0.015 + deep / 2, w, 0.13, deep)
    beam(trim, frame, ivory, 0, 0.03, 0.19, w, 0.12, 0.32)
    if (w > 2.2) {
      // A sloping valance remains legible from the bird's-eye camera.
      const rise = 0.7,
        depth = 0.68
      const length = Math.min(w + 0.04, 10.4)
      beam(trim, frame, ink, 0, h - rise, 0.77, length, 0.14, 0.12)
      beam(trim, frame, accent, 0, h - rise + 0.01, 0.84, length, 0.075, 0.05)
      sign(
        base,
        spec.name,
        point(frame, 0, h - rise * 0.5 + 0.05, 0.47),
        a,
        length,
        Math.hypot(depth, rise),
        back,
        fg,
        Math.atan2(depth, rise),
      )
    }
    if (spec.art === 'la-pimienta-rosa') {
      const paint = paintings[1]
      plate(base, textures.rosa, point(paint.frame, 0, 4.76, 0.37), paint.frame[2], paint.w, paint.h)
    }
  }
  base.add(trim.mesh())
  return base
}

// Convert Brisa's centre-based boxes with pitched roofs, fins and mullions
// into the same flat bands of light and shade as the surrounding blocks.
function slab(batch, [color, x, y, z, w, h, d, yaw = 0, rx = 0, rz = 0]) {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, yaw, rz, 'YXZ'))
  const corners = Array.from({ length: 8 }, (_, n) => {
    const p = new T.Vector3(
      (n & 1 ? 0.5 : -0.5) * w,
      (n & 2 ? 0.5 : -0.5) * h,
      (n & 4 ? 0.5 : -0.5) * d,
    ).applyMatrix4(m)
    return [x + p.x, y + p.y, z + p.z]
  })
  for (const [f, i, j, k, l] of [
    [0.64, 0, 1, 3, 2],
    [0.86, 4, 5, 7, 6],
    [1, 2, 3, 7, 6],
    [0.44, 0, 1, 5, 4],
    [0.88, 0, 2, 6, 4],
    [0.55, 1, 3, 7, 5],
  ]) {
    batch.quad(color, corners[i], corners[j], corners[k], corners[l], f)
  }
}

export function monument(name, blocks) {
  const root = new T.Group()
  const b = new Batch()
  for (const block of blocks) root.add(building(block, 0))
  const spec = civic[name]
  if (spec) {
    for (const box of spec.boxes) slab(b, box)
    for (const [color, ...points] of spec.panes) {
      if (points.length === 3) b.tri(color, ...points)
      else b.quad(color, ...points)
    }
    for (const [text, x, y, z, a, w, h, bg, fg] of spec.labels) {
      const large = text.startsWith('TEATRE ') || text.startsWith('FRANCESC')
      sign(root, text, [x, y, z], a, w, large ? h * 1.14 : h, bg, fg)
    }
  } else if (name === 'station') station(root, b, blocks[0].p)
  root.add(b.mesh())
  return root
}

// Bayer's painted wall and the open concrete bays above it. The original
// cadastral outline remains the collision boundary beneath both panels.
export function paintedWall() {
  const { frame: f, w, h } = paintings[0]
  const b = new Batch()
  beam(b, f, ink, 0, 0, 0.06, w, 2.77, 0.25)
  beam(b, f, ivory, 0, 0.18, 0.2, w - 0.13, 2.41, 0.11)
  beam(b, f, '#33344a', 0, 2.76, 0.04, w, 3.42, 0.34)
  for (const y of [2.67, 6.11]) {
    beam(b, f, '#d7a982', 0, y, 0.19, w + 0.12, 0.23, 0.5)
    beam(b, f, ivory, 0, y + 0.23, 0.24, w + 0.15, 0.08, 0.56)
  }
  for (let i = 0; i < 7; i++) {
    const u = ((i - 3) * (w - 0.25)) / 6
    beam(b, f, '#dfba91', u, 2.92, 0.17, 0.24, 3.23, 0.52)
    if (i === 6) break
    beam(b, f, '#686073', u + 1.96, 3, 0.26, 3.64, 0.52, 0.06)
    beam(b, f, '#444058', u + 2.6, 3, 0.27, 0.15, 3, 0.12)
    beam(b, f, '#bb9170', u + 1.96, 5.51, 0.23, 3.64, 0.48, 0.12)
    beam(b, f, '#f1bc8e', u + 1.96, 3.73, 0.26, 3.6, 0.07, 0.07)
  }
  const mesh = b.mesh()
  // Slightly angled toward the sky for the high camera.
  plate(mesh, textures.mural, point(f, 0, 1.39, 0.49), f[2], w - 0.22, h + 0.18, 0.18)
  return mesh
}

// Dimensions and local axes from Brisa centre.js, adapted for the high camera.
function station(group, b, path) {
  const [x, z] = path[2],
    [u, v] = path[4],
    a = -Math.atan2(v - z, u - x)
  const f = [x, z, a]
  const wall = (color, t, y, d, w, h, r) => beam(b, f, color, t, y, d, w, h, r)
  // Parapet, recessed wing and slatted screen along the concourse.
  for (const [i, [x, z]] of path.entries()) {
    const [u, v] = path[(i + 1) % path.length],
      length = Math.hypot(u - x, v - z)
    b.box(ink, (x + u) / 2, 8.13, (z + v) / 2, length + 0.1, 0.12, 0.25, (u - x) / length, (v - z) / length)
    b.box(
      ivory,
      (x + u) / 2,
      8.25,
      (z + v) / 2,
      length + 0.18,
      0.18,
      0.26,
      (u - x) / length,
      (v - z) / length,
    )
  }
  wall('#d9c6a9', -11, 0, -1.29, 22, 7, 0.52)
  wall('#3d4452', -11, 4.52, -0.95, 21.9, 2.1, 0.14)
  for (let j = 0; j < 11; j++) wall(ivory, -11, 4.65 + j * 0.188, -0.84, 21.9, 0.071, 0.18)
  for (let j = 0; j < 7; j++) wall(ivory, -1.66 - 3.18 * j, 4.55, -0.77, 0.063, 2.1, 0.08)
  for (let j = 0; j < 21; j++) wall('#994434', 10.7, 0.11 + j * 0.39, 0.006, 21.8, 0.028, 0.025)
  for (let k = 0; k < 10; k++) {
    wall('#efaa7b', 2.15 + k * 2.06, 6.4, 0.065, 0.88, 0.92, 0.19)
    wall(ink, 2.15 + k * 2.06, 6.5, 0.18, 0.66, 0.68, 0.07)
  }
  const arch = (t) => 0.5 + 2.65 * (1 - ((t - 6.1) / 5.11) ** 2)
  for (let i = 0; i < 24; i++) {
    const lo = 0.99 + (10.22 * i) / 24,
      hi = 0.99 + (10.22 * (i + 1)) / 24
    b.quad(
      i < 14 ? '#34556a' : '#253c52',
      point(f, lo, 0.5, 0.13),
      point(f, hi, 0.5, 0.13),
      point(f, hi, arch(hi), 0.13),
      point(f, lo, arch(lo), 0.13),
    )
    b.quad(
      ivory,
      point(f, lo, arch(lo), 0.17),
      point(f, hi, arch(hi), 0.17),
      point(f, hi, arch(hi) + 0.15, 0.17),
      point(f, lo, arch(lo) + 0.15, 0.17),
    )
  }
  for (let j = -3; j <= 3; j++)
    wall(ivory, 6.1 + j * 1.29, 0.49, 0.21, 0.115, arch(6.1 + j * 1.29) - 0.49, 0.12)
  wall(ivory, 6.1, 0.37, 0.15, 10.37, 0.13, 0.17)
  wall('#24475d', 17.5, 0, 0.1, 7.6, 3.39, 0.15)
  for (let i = 0; i < 6; i++) wall(ivory, 13.7 + 1.52 * i, 0, 0.21, 0.11, 3.39, 0.11)
  wall(ink, 12.92, 3.39, 0.5, 19.5, 0.22, 1.3)
  wall(ivory, 12.92, 3.61, 0.5, 19.5, 0.58, 1.3)
  sign(group, 'B E N I C À S S I M', point(f, 7.4, 5.24, 0.15), a, 11.38, 1.44, null, ivory)
  sign(group, 'ESTACIÓ', point(f, 17.4, 3.9, 1.18), a, 4.92, 0.71, '#15455f', ivory)
  for (let j = 0; j < 8; j++) wall('#23634a', 14.3, 4.73 + j * 0.14, 0.16, 1.35 - j * 0.17, 0.14, 0.1)
  sign(group, 'adif', point(f, 16.56, 5.18, 0.16), a, 2.63, 1.17, null, ink)
  // Roof vents and the long seam of the service wing.
  for (const t of [-12, -7, 4, 8, 19]) {
    wall('#594758', t, 8.26, -3.42, 2.24, 0.15, 1.73)
    wall('#dfcaaa', t, 8.41, -3.42, 2.17, 0.23, 1.61)
    for (let i = 0; i < 5; i++) wall('#52455a', t, 8.65, -3.94 + i * 0.26, 1.85, 0.02, 0.17)
  }
  for (const x of [3.1, 4, 7.44, 14.4, 17.2, 19.86]) {
    const height = x < 11 ? Math.min(arch(x), arch(x + 1.31)) - 0.65 : 2.91
    const base = x < 11 ? 0.55 : 0.22,
      depth = x < 11 ? 0.16 : 0.183
    b.quad(
      '#568ca0',
      point(f, x, base, depth),
      point(f, x + 0.34, base, depth),
      point(f, x + 1.31, base + height, depth),
      point(f, x + 0.97, base + height, depth),
    )
  }
  wall(ink, 17.5, 2.49, 0.22, 7.6, 0.1, 0.09)
  for (const x of [16.54, 16.91]) wall(ivory, x, 0.76, 0.24, 0.055, 0.92, 0.07)
  for (let j = -17; j <= 12; j += 3.8) {
    wall(ink, j, 0, 1.53, 0.21, 0.65, 0.21)
    wall(ivory, j, 0.54, 1.53, 0.22, 0.07, 0.22)
  }
  for (const t of [-5, -16]) {
    wall(ink, t, 0, 0.1, 2.53, 0.59, 0.56)
    wall('#e5a159', t, 0.6, 0.1, 2.62, 0.08, 0.7)
  }
}

export function cafe(index) {
  const { p: f, width: w, depth: d } = canopies[index]
  const white = index === 0,
    cloth = white ? '#fff5dc' : '#ffe3b1',
    trim = white ? ink : '#823736'
  const b = new Batch()
  for (const s of [-1, 1]) {
    for (const u of [-w * 0.48, -1.35, 1.35, w * 0.48])
      beam(b, f, trim, u, 0, s * (d / 2 - 0.08), 0.09, 3, 0.1)
    beam(b, f, trim, 0, 2.7, (s * d) / 2, w, 0.09, 0.13)
    beam(b, f, cloth, 0, 2.79, (s * d) / 2, w, 0.39, 0.11)
    beam(b, f, trim, 0, 3.21, s * d * 0.42, w, 0.08, 0.09)
  }
  beam(b, f, cloth, 0, 3.08, 0, w, 0.12, d)
  for (const u of [-w * 0.33, 0, w * 0.33]) {
    beam(b, f, trim, u, 0, 0, 0.14, 0.9, 0.13)
    beam(b, f, '#ffb360', u, 0.9, 0, 1.25, 0.12, 0.94)
    for (const s of [-1, 1]) beam(b, f, '#218781', u + s * 0.79, 0.04, 0, 0.44, 0.53, 0.56)
  }
  const root = b.mesh()
  const label = white ? 'el CORB  ·  ROCK CAFÉ' : 'CASA VICENTE'
  for (const s of [-1, 1])
    sign(
      root,
      label,
      point(f, 0, 2.99, s * (d / 2 + 0.065)),
      f[2] + (s < 0 ? Math.PI : 0),
      w * 0.83,
      0.45,
      cloth,
      trim,
    )
  sign(root, label, point(f, 0, 3.24, 0), f[2], w * 0.95, 1.58, cloth, trim, Math.PI / 2)
  return root
}

// An open truss instead of a canopy keeps the drum kit visible from above.
export function concertStage(stage) {
  const f = [stage.x, stage.z, -Math.PI / 2],
    group = new T.Group(),
    t = new Batch()
  const box = (...args) => beam(t, f, ...args)
  const steel = '#9aa0b5',
    gold = '#ffd435',
    hot = '#ed235f',
    aqua = '#21e3dc'
  box(ink, 0, 0, 0, stage.width, 0.96, stage.depth)
  box('#624878', 0, 0.96, 0, 11.86, 0.09, 3.91)
  box(hot, 0, 0.21, 2.01, 12, 0.16, 0.04)
  box(gold, 0, 0.86, 2.01, 12, 0.08, 0.04)
  box(ink, 0, 1.04, -1.89, 11.7, 5.54, 0.18)
  for (let i = 0; i < 13; i++) {
    box(i % 2 ? '#842266' : '#47295e', (i - 6) * 0.88, 1.05, -1.74, 0.88, 5.44, 0.15)
    if (Math.abs(i - 6) > 4) box(ink, (i - 6) * 0.89, 6.83, 0.07, 0.11, 0.23, 3.93)
  }
  // The rear screen leans up towards the orthographic camera. Leave a clear sight line
  // between the lighting bars for the name and the drummer, even from the street.
  const screen = point(f, 0, 5.04, -0.83)
  const tilt = 0.49
  plate(group, new T.MeshBasicMaterial({ color: '#200f25' }), screen, f[2], 9.92, 2.88, tilt)
  plate(group, textures.extremoduro, point(f, 0, 5.06, -0.79), f[2], 8.38, 2.54, tilt)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const delta = 0.47 * (i - 2)
      box(
        i % 2 ? hot : gold,
        side * 4.65,
        5 + delta * Math.cos(tilt),
        -0.76 - delta * Math.sin(tilt),
        0.13,
        0.22,
        0.07,
      )
    }
  }
  for (const side of [-1, 1]) {
    for (const d of [-1.77, 1.63]) {
      for (const delta of [-0.16, 0.16]) box(steel, side * 5.7 + delta, 1, d, 0.083, 6.1, 0.09)
      for (let j = 0; j < 14; j++) box(ink, side * 5.7, 1 + j * 0.46, d, 0.45, 0.09, 0.13)
    }
    for (const delta of [-0.18, 0.18]) box(steel, 0, 7 + delta, side * 1.78, 12.2, 0.09, 0.09)
    for (let i = 0; i < 24; i++) box(ink, i * 0.51 - 5.86, 6.83, side * 1.78, 0.11, 0.4, 0.1)
    for (let i = 0; i < 6; i++) {
      const u = side * (i * 0.89 + 0.93),
        col = [hot, gold, aqua][i % 3]
      box(ink, u, 6.37, 1.78, 0.59, 0.53, 0.62)
      box(col, u, 6.4, 2.11, 0.46, 0.41, 0.06)
      box(col, u, 1.06, 1.65, 0.55, 0.04, 0.48)
    }
    for (const u of [3.1, 4.46]) {
      box(ink, side * u, 1.05, -0.79, 1.2, 1.36, 1.31)
      box('#4d4960', side * u, 1.16, -0.12, 1.05, 0.99, 0.06)
      box(gold, side * u, 2.22, -0.12, 1.05, 0.06, 0.06)
    }
    for (let i = 0; i < 2; i++) {
      const u = side * 4.55,
        y = 1.05 + i * 1.39
      box(ink, u, y, 0.51, 1.66, 1.38, 1.26)
      box('#605475', u, y + 0.07, 1.16, 1.48, 1.24, 0.045)
      for (let j = 0; j < 20; j++) {
        const pt = (index, r, d) =>
          point(
            f,
            u + Math.cos((index * Math.PI) / 10) * r,
            y + 0.69 + Math.sin((index * Math.PI) / 10) * r,
            d,
          )
        for (const [r, d, col] of [
          [0.59, 1.19, ink],
          [0.48, 1.2, '#463856'],
          [0.24, 1.21, ink],
          [0.17, 1.22, hot],
        ]) {
          t.tri(col, pt(j, r, d), pt(j + 1, r, d), pt(j, 0, d))
        }
      }
    }
    box(ink, side * 2.33, 1.05, 1.07, 0.08, 1.44, 0.08)
    box(steel, side * 2.33, 2.49, 1.07, 0.42, 0.09, 0.11)
    box(ink, side * 2.33, 2.46, 1.22, 0.18, 0.16, 0.18)
  }
  // The centre microphone stays behind when the singer jumps.
  box(ink, 0.06, 1.05, 1.6, 0.08, 1.58, 0.08)
  box(steel, 0.2, 2.58, 1.6, 0.38, 0.09, 0.11)
  box(ink, 0.39, 2.54, 1.6, 0.18, 0.16, 0.18)
  // Tom-toms, brass cymbals and bass drum.
  const drum = (u, y, d, r, h, col, vertical = false) => {
    for (let i = 0; i < 16; i++) {
      const pt = (j, k) => {
        const a = (j * Math.PI) / 8,
          x = u + r * Math.cos(a),
          q = r * Math.sin(a)
        return vertical ? point(f, x, y + q, d + k) : point(f, x, y + k, d + q)
      }
      t.quad(col, pt(i, 0), pt(i + 1, 0), pt(i + 1, h), pt(i, h), i % 4 ? 0.83 : 0.59)
      t.tri(
        vertical ? ink : col === gold ? gold : ivory,
        pt(i, h),
        pt(i + 1, h),
        point(f, u, vertical ? y : y + h, vertical ? d + h : d),
      )
    }
  }
  const kit = drumSeat.z - stage.z
  drum(kit, 1.72, -0.58, 0.68, 0.88, hot, true)
  for (const side of [-1, 1]) {
    drum(kit + 0.61 * side, 1.84, -0.46, 0.47, 0.64, hot)
    box(steel, kit + side * 1.26, 1.05, -0.74, 0.09, 1.73, 0.09)
    drum(kit + side * 1.26, 2.78, -0.74, 0.55, 0.09, gold)
  }
  sign(group, '★', point(f, kit, 1.71, 0.32), f[2], 0.84, 0.84, null, ivory)
  sign(group, 'EL CORB  •  EN DIRECTO', point(f, 0, 0.55, 2.22), f[2], 6.9, 0.67, ink, ivory, 0.45)
  group.add(t.mesh())
  return group
}

export function terrace() {
  const batch = new Batch()
  for (const [u, v, count] of cafeTables) {
    const { x, z } = onPlaza(u, v)
    const f = [x, z, terraceAngle]
    const b = (...args) => beam(batch, f, ...args)
    const wood = '#e89850',
      teal = '#15878b',
      straw = '#ffcc65'
    for (let i = 0; i < count; i++) {
      const a = (i - (count - 1) / 2) * seatGap
      b(ink, a, 0, 0, 0.62, 0.06, 0.6)
      b(ink, a, 0.06, 0, 0.14, 0.74, 0.14)
      b(ink, a, 0.78, 0, seatGap, 0.11, 1.68)
      b(i % 2 ? wood : '#ffb45c', a, 0.89, 0, seatGap - 0.024, 0.04, 1.63)
      // A checked runner, tapas and green bottles join all the pushed-together tables.
      b('#f45545', a, 0.934, 0, seatGap, 0.014, 0.43)
      for (let j = 0; j < 4; j++) b('#ff9375', a - 0.64 + j * 0.39, 0.95, 0, 0.14, 0.012, 0.43)
      b(ivory, a + 0.24, 0.97, 0, 0.48, 0.06, 0.32)
      b(i % 2 ? '#85a136' : '#db6e2b', a + 0.24, 1.04, 0, 0.31, 0.06, 0.2)
      const bottle = i % 3 ? '#1f6349' : '#894524'
      b(bottle, a - 0.38, 0.95, 0.03, 0.17, 0.38, 0.16)
      b(bottle, a - 0.38, 1.32, 0.03, 0.085, 0.18, 0.085)
      b(ivory, a - 0.38, 1.05, 0.03, 0.18, 0.14, 0.17)
      b('#f83650', a - 0.38, 1.42, 0.03, 0.1, 0.047, 0.1)
      for (const sign of [-1, 1]) {
        const seat = sign * 1.35
        b(ink, a, 0.03, seat, 0.68, 0.39, 0.62)
        b(teal, a, 0.42, seat, 0.78, 0.09, 0.75)
        b('#095463', a, 0.44, seat + 0.34 * sign, 0.79, 0.51, 0.085)
        b(teal, a, 0.95, seat + 0.34 * sign, 0.8, 0.075, 0.09)
        b('#bd5d17', a - 0.2, 0.94, 0.52 * sign, 0.22, 0.35, 0.21)
        b(straw, a - 0.2, 1.03, 0.52 * sign, 0.24, 0.28, 0.22)
        b(ivory, a - 0.2, 1.31, 0.52 * sign, 0.25, 0.055, 0.23)
      }
    }
  }
  return batch.mesh()
}
