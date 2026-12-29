import city from '../data/casco.json' with { type: 'json' }
import { footprint } from './locations.js'
import { west, north, east, south } from './navigation.js'
import { line } from './paving.js'
import { stationStop } from './tour.js'
import { yaw } from './world.js'
import { look } from './look.js'

const tau = 2 * Math.PI
function ring(c, x, y, r, fill, outline, width = 2) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (outline) {
    c.strokeStyle = outline
    c.lineWidth = width
    c.stroke()
  }
}

const mapWidth = east - west,
  mapHeight = south - north
function paper(tones) {
  const sheet = document.createElement('canvas')
  sheet.width = mapWidth * 3
  sheet.height = mapHeight * 3
  const c = sheet.getContext('2d')
  c.scale(3, 3)
  c.translate(-west, -north)
  c.fillStyle = tones.ground
  c.fillRect(west, north, mapWidth, mapHeight)
  for (const { p } of city.roads) {
    c.beginPath()
    line(c, p, false)
    c.strokeStyle = tones.road
    c.lineWidth = 3
    c.stroke()
  }
  for (const b of [...city.blocks, ...city.cars, footprint]) {
    c.beginPath()
    line(c, b.p)
    c.fillStyle = b.church ? tones.church : b.civic ? tones.civic : b.style != null ? tones.shop : tones.block
    c.fill()
    c.lineWidth = 0.25
    c.strokeStyle = tones.edge
    c.stroke()
  }
  return sheet
}
let chart
export function drawMap(canvas, g, full = false) {
  const tones = look.map
  const { ink, yellow, mint, pink, milk } = tones
  const title = (c, text, x, y, size, color) => {
    c.font = size + 'px ' + tones.font
    c.textAlign = 'center'
    c.lineWidth = size * 0.2
    c.lineJoin = 'round'
    c.strokeStyle = ink
    c.strokeText(text, x, y)
    c.fillStyle = color
    c.fillText(text, x, y)
  }
  chart ??= paper(tones)
  const ctx = canvas.getContext('2d')
  const s = canvas.width,
    h = canvas.height
  const ratio = full ? s / mapWidth : s / 84
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, s, h)
  ctx.save()
  ctx.translate(s / 2, h / 2)
  ctx.scale(ratio, ratio)
  if (!full) ctx.rotate(yaw)
  ctx.translate(full ? -(west + east) / 2 : -g.hero.x, full ? -(north + south) / 2 : -g.hero.z)
  ctx.drawImage(chart, west, north, mapWidth, mapHeight)
  const k = full ? 3 : 1
  const { x, z } = stationStop
  ring(ctx, x, z, 2.52 * k, '#7abaff', ink, 0.7 * k)
  if (full) title(ctx, 'ESTACIÓ', x, z - 13, 18, '#aeedff')
  if (g.route.length) {
    ctx.save()
    ctx.beginPath()
    for (const a of g.route) ctx.lineTo(a.x, a.z)
    ctx.setLineDash([2.4 * k, 1.5 * k])
    ctx.strokeStyle = yellow
    ctx.lineWidth = k
    ctx.stroke()
    ctx.restore()
  }
  if (g.phase && g.guide) {
    const a = g.guide.target
    ring(ctx, a.x, a.z, 3.1 * k, yellow, ink, k * 0.5)
    if (full)
      title(
        ctx,
        g.phase === 'street' ? 'EL CORB' : g.phase === 'concert' ? 'ESCENARIO' : 'RESCATE',
        a.x,
        a.z + 14,
        14,
        yellow,
      )
  }
  for (const m of g.mobs) ring(ctx, m.x, m.z, 1.22 * k, pink)
  for (const a of g.sites) {
    ring(ctx, a.x, a.z, 2.52 * k, a.used ? '#645976' : yellow, ink, k * 0.7)
    if (full) {
      ctx.font = tones.label
      ctx.textAlign = 'center'
      ctx.lineWidth = 2.8
      ctx.strokeStyle = ink
      const label = g.sites.indexOf(a) + 1 + ' · ' + a.name
      ctx.strokeText(label, a.x, a.z - 11)
      ctx.fillStyle = a.used ? '#c2afaa' : milk
      ctx.fillText(label, a.x, a.z - 11)
    }
  }
  ring(ctx, g.hero.x, g.hero.z, 2.48 * k, mint, ink, 0.82 * k)
  ring(ctx, g.hero.x, g.hero.z, 4.2 * k, null, milk, 0.57 * k)
  ctx.restore()
}
