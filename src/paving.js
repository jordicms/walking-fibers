import city from '../data/casco.json' with { type: 'json' }
import { west, east, north, south } from './navigation.js'
import { look } from './look.js'
export const tileSize = 32
export const palms = [...city.plaza.palms, ...city.plaza.datileras]
const paths = city.roads.filter((r) => !['footway', 'path', 'steps', 'pedestrian'].includes(r.kind))
const plaza = city.roads.find((r) => r.name === 'Plaça de la Constitució').p
const motifs = ['#f65756', '#ffdf69', '#59d9c6', '#dd8276', '#fdf0be']
export function seeded(s) {
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function line(ctx, poly, close = true) {
  ctx.moveTo(...poly[0])
  for (let i = 1; i < poly.length; i++) ctx.lineTo(...poly[i])
  if (close) ctx.closePath()
}

export function paintTile(x, z, hidden, res = 24) {
  const size = tileSize
  const c = document.createElement('canvas')
  c.width = c.height = size * res
  const ctx = c.getContext('2d', { alpha: false })
  ctx.scale(res, res)
  ctx.translate(-x, -z)
  const rand = seeded(x * 571 + z)
  function box(color, u, v, w, h) {
    ctx.fillStyle = look.paint(color)
    ctx.fillRect(u, v, w, h)
  }
  function disk(color, u, v, r) {
    ctx.fillStyle = look.paint(color)
    ctx.beginPath()
    ctx.arc(u, v, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const near = ([a, b]) => a > x - 10 && a < x + size + 10 && b > z - 10 && b < z + size + 10
  const bounds = (p) =>
    p.some((v) => v[0] >= x - 15) &&
    p.some((v) => v[0] <= x + size + 12) &&
    p.some((v) => v[1] >= z - 15) &&
    p.some((v) => v[1] <= z + size + 12)
  const blocks = city.blocks.filter((b) => !hidden?.has(b.p) && bounds(b.p))
  // Broken joints, two-tone pavers and a border of inlaid stone at the church.
  box('#c49984', x, z, size, size)
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 32; j++) {
      box(
        ['#dbb092', '#e0b699', '#dfb496', '#deb295', '#e4ba9e'][Math.floor(rand() * 5)],
        x + i + 0.02,
        z + j + 0.02,
        0.96,
        0.96,
      )
      box('#efd1ac', x + i + 0.02, z + j + 0.02, 0.96, 0.035)
    }
  ctx.beginPath()
  line(ctx, plaza)
  ctx.fillStyle = look.paint('#75556222')
  ctx.fill()
  ctx.strokeStyle = look.paint('#b17769')
  ctx.lineWidth = 0.38
  ctx.stroke()
  ctx.strokeStyle = look.paint('#ffda91')
  ctx.lineWidth = 0.12
  ctx.stroke()
  for (const p of city.parks) {
    ctx.beginPath()
    line(ctx, p)
    ctx.fillStyle = look.paint('#759e6b')
    ctx.fill()
    ctx.lineWidth = 0.28
    ctx.strokeStyle = look.paint('#efc384')
    ctx.stroke()
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  // Brisa's four railway lines run along the rear of the present station.
  for (const p of city.rails.filter(bounds)) {
    ctx.beginPath()
    line(ctx, p, false)
    ctx.lineWidth = 3.64
    ctx.strokeStyle = look.paint('#716172')
    ctx.stroke()
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1],
        [u, v] = p[i],
        d = Math.hypot(u - a, v - b)
      ctx.save()
      ctx.translate(a, b)
      ctx.rotate(Math.atan2(v - b, u - a))
      for (let j = 0.1; j < d; j += 0.78) box('#443843', j, -1.34, 0.26, 2.68)
      for (const side of [-0.84, 0.84]) {
        box('#282134', 0, side - 0.12, d, 0.24)
        box('#bac0b6', 0, side - 0.09, d, 0.1)
      }
      ctx.restore()
    }
  }
  const roads = paths.filter((r) => bounds(r.p))
  for (const [w, color] of [
    [1.8, '#946f68'],
    [1.68, '#edc3a2'],
    [0.47, '#573e50'],
    [0.33, '#fae0b1'],
    [0, '#5d5765'],
  ]) {
    for (const r of roads) {
      ctx.beginPath()
      line(ctx, r.p, false)
      ctx.lineWidth = r.w + w
      ctx.strokeStyle = look.paint(w === 0 && r.kind === 'living_street' ? '#9d7873' : color)
      ctx.stroke()
    }
  }
  ctx.lineCap = 'butt'
  for (const r of roads) {
    ctx.beginPath()
    line(ctx, r.p, false)
    ctx.setLineDash(r.w > 6 ? [2, 0.95] : [0.6, 1])
    ctx.lineWidth = 0.12
    ctx.strokeStyle = look.paint(r.w > 6 ? '#ebd4a9' : '#fbdaae66')
    ctx.stroke()
    ctx.setLineDash([])
    for (let i = 1; i < r.p.length; i++) {
      const [a, b] = r.p[i - 1],
        [u, v] = r.p[i],
        l = Math.hypot(u - a, v - b)
      ctx.save()
      ctx.translate(a, b)
      ctx.rotate(Math.atan2(v - b, u - a))
      if (l > 12) {
        box('#514854', 6, r.w * 0.5 - 0.4, 1, 0.32)
        for (let j = 0; j < 8; j++) box('#736a70', 6.05 + j * 0.12, r.w * 0.5 - 0.39, 0.055, 0.28)
        disk('#4f4356', l * 0.5, 0.68, 0.4)
        disk('#726571', l * 0.5, 0.68, 0.35)
        for (const shift of [-0.16, 0, 0.16]) box('#53465b', l * 0.5 + shift, 0.46, 0.05, 0.44)
      }
      ctx.restore()
    }
  }
  for (const [a, b, t, w] of city.crossings.filter(near)) {
    ctx.save()
    ctx.translate(a, b)
    ctx.rotate(-t)
    for (let j = -w / 2 + 0.24; j < w / 2 - 0.2; j += 0.79) box('#fff1cf', j, -1.47, 0.38, 2.94)
    ctx.restore()
  }

  // Overlapping projected walls are painted in a single pass so shadows meet cleanly.
  ctx.beginPath()
  for (const { p, h = 14 } of blocks) {
    const dx = Math.min(10, h * 0.54),
      dz = dx * 0.56
    line(
      ctx,
      p.map(([u, v]) => [u + dx, v + dz]),
    )
    for (let i = 0; i < p.length; i++) {
      const [a, b] = p[i],
        [u, v] = p[(i + 1) % p.length]
      const path = [
        [a, b],
        [u, v],
        [u + dx, v + dz],
        [a + dx, b + dz],
      ]
      line(ctx, (u - a) * dz - (v - b) * dx < 0 ? path.reverse() : path)
    }
  }
  ctx.fillStyle = look.paint('#35295459')
  ctx.fill()
  for (const { p } of blocks) {
    ctx.beginPath()
    line(ctx, p)
    ctx.strokeStyle = look.paint('#43244444')
    ctx.lineWidth = 0.67
    ctx.stroke()
    ctx.lineWidth = 0.25
    ctx.strokeStyle = look.paint('#362039')
    ctx.stroke()
  }
  for (const [a, b, r] of [...city.trees, ...palms].filter(near)) {
    const palm = palms.some((p) => p[0] === a && p[1] === b)
    const w = palm ? 2.45 : Math.min(2.4, r || 1.8)
    ctx.save()
    ctx.translate(a, b)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(2.5, 1.4)
    ctx.lineWidth = 0.25
    ctx.strokeStyle = look.paint('#3c294a66')
    ctx.stroke()
    ctx.translate(2.5, 1.4)
    ctx.beginPath()
    for (let k = 0; k < 11; k++) {
      ctx.rotate(6.283 / 11)
      ctx.moveTo(0, 0)
      ctx.ellipse(w * 0.44, 0, w * 0.5, palm ? 0.19 : w * 0.46, 0, 0, 6.284)
    }
    ctx.fillStyle = look.paint('#39274258')
    ctx.fill()
    ctx.restore()
    box('#825854', a - 0.7, b - 0.7, 1.4, 1.4)
    box('#523946', a - 0.55, b - 0.55, 1.1, 1.1)
  }

  for (const car of city.cars) {
    if (!near([car.x, car.z])) continue
    ctx.save()
    ctx.translate(car.x, car.z)
    ctx.rotate(-car.a)
    for (const side of [-1, 1]) box('#ffedbfaa', side * 1.14, -2.37, 0.071, 4.74)
    box('#36223960', -0.89, -1.84, 2.21, 4.23)
    box('#21162d88', -1, -2.06, 2.03, 4.19)
    ctx.restore()
  }
  for (let i = 0; i < 1600; i++) {
    const u = x + rand() * size,
      v = z + rand() * size
    if (i < 110) {
      ctx.save()
      ctx.translate(u, v)
      ctx.rotate(rand() * Math.PI)
      box(motifs[i % 5], 0, 0, 0.08, 0.19)
      ctx.restore()
    } else box(i % 2 ? '#49223c28' : '#fffad429', u, v, rand() * 0.16, 0.05)
  }
  ctx.strokeStyle = look.paint('#1a1628')
  ctx.lineWidth = 1.1
  ctx.strokeRect(west, north, east - west, south - north)
  ctx.setLineDash([0.82, 0.82])
  ctx.strokeStyle = look.paint('#ffcc27')
  ctx.lineWidth = 0.9
  ctx.strokeRect(west, north, east - west, south - north)
  return c
}
