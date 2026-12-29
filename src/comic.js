import { campanar, corb, rescue, footprint, stage } from './locations.js'
import { sprite } from './actors.js'
import { enemies, distance } from './game.js'
import { screenVector, sin, yaw } from './world.js'
import city from '../data/casco.json' with { type: 'json' }
import { west, north, east, south } from './navigation.js'
import { stationStop } from './tour.js'
import { line } from './paving.js'

const ink = '#20192f',
  yellow = '#ffdc36',
  mint = '#27ffd9',
  pink = '#ff285d',
  milk = '#fff6d8'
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
function title(c, text, x, y, size, color = milk) {
  c.font = size + 'px Bangers'
  c.textAlign = 'center'
  c.lineWidth = size * 0.17
  c.lineJoin = 'round'
  c.strokeStyle = ink
  c.strokeText(text, x, y)
  c.fillStyle = color
  c.fillText(text, x, y)
}
function burst(c, x, y, r, n, col) {
  c.beginPath()
  for (let j = 0; j <= 2 * n; j++) {
    const a = (j * Math.PI) / n,
      l = j % 2 ? r * 0.41 : r * (1.15 + 0.18 * Math.cos(j * 2.7))
    c.lineTo(x + l * Math.cos(a), y + l * Math.sin(a))
  }
  c.closePath()
  c.fillStyle = col
  c.fill()
  c.strokeStyle = ink
  c.lineWidth = 1.6
  c.stroke()
}
function soundWave(c, x, y, r, angle, arc, color) {
  c.save()
  c.translate(x, y)
  c.scale(1, sin)
  const [u, v] = screenVector(Math.cos(angle), Math.sin(angle))
  const a = Math.atan2(v, u)
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, r, a - arc, a + arc)
  c.closePath()
  c.fillStyle = color + '28'
  c.fill()
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.arc(0, 0, r * (1 - i * 0.17), a - arc * (1 - 0.23 * i), a + arc * (1 - 0.23 * i))
    c.strokeStyle = ink
    c.lineWidth = 7 - i
    c.stroke()
    c.strokeStyle = i === 1 ? milk : color
    c.lineWidth = 4 - i
    c.stroke()
  }
  c.restore()
}
function streetScene(world, g, actors) {
  const { ctx: c, scale: s, w, h } = world
  const p = g.hero,
    t = g.t
  if (t < 3.65) {
    // Families run towards the open square, the group breaks in both directions.
    const fleeing = ['carlos', 'david', 'javier', 'migue', 'rafa', 'pepe', 'tu', 'fede'].filter(
      (id) => id !== p.look,
    )
    for (let i = 0; i < 14; i++) {
      const child = i >= 7,
        id = fleeing[i % 7],
        k = Math.max(0, t - (i % 4) * 0.1)
      const right = i % 7 === 6
      const a = {
        kind: id,
        x: campanar.x - 1.6 - (i % 3) * 1.48 - k * (right ? -1.35 : 2.4 + (i % 3) * 0.66),
        z: campanar.z + ((i % 7) - 3) * 1.3 + (right ? 4.7 : -3.3 - (i % 4) * 0.46) * k,
        dir: right ? 1 : -2.3,
        offset: i * 0.22,
      }
      const [x, y] = world.project(a)
      actors.push({ a, x, y, scale: s * (child ? 0.57 : 0.93), alpha: Math.min(1, (3.65 - t) * 1.7), child })
    }
  }
  if (distance(p, rescue) < 40) {
    const [x, y] = world.project(rescue),
      free = g.phase === 'rescue'
    const a = { ...rescue, kind: g.friend, dir: -2, idle: true }
    actors.push({ a, x, y, scale: s * 1.14 })
    c.save()
    c.translate(x, y)
    c.scale(1, sin)
    ring(c, 0, 0, s * 1.98, free ? '#4efbba66' : '#ffce2933', free ? mint : yellow, 3)
    c.restore()
    title(
      c,
      g.friend === 'fede' ? 'FEDE' : 'COLEGA',
      x,
      y - s * 3.32 + Math.sin(t * 5) * 3,
      Math.max(20, s * 0.88),
      free ? mint : yellow,
    )
  }
  if (g.phase === 'street') {
    const [x, y] = world.project(corb)
    if (x > -70 && x < w + 70 && y > -50 && y < h + 80) {
      c.save()
      c.translate(x, y)
      c.scale(1, sin)
      ring(c, 0, 0, s * 2.7, '#ffec783b', yellow, 3)
      c.restore()
      title(c, 'EL CORB', x, y - s * 1.2, Math.max(24, s * 1.18), yellow)
    }
  }
  if (g.phase === 'concert') {
    c.save()
    c.globalCompositeOperation = 'screen'
    for (const side of [-1, 1]) {
      const [x, y] = world.project({ x: stage.x - 2, z: stage.z + side * 3.6 })
      const [u, v] = world.project({ x: stage.x - 9, z: stage.z + side * Math.sin(t * 1.9) * 5 })
      const top = y - s * 5.23 * Math.sqrt(1 - sin * sin)
      const grad = c.createLinearGradient(x, top, u, v)
      grad.addColorStop(0, side > 0 ? '#46e7ffab' : '#ff24679c')
      grad.addColorStop(1, side > 0 ? '#22ddff1f' : '#ff246722')
      c.fillStyle = grad
      c.beginPath()
      c.moveTo(x, top)
      c.lineTo(u - s * 1.25, v)
      c.lineTo(u + s * 1.25, v)
      c.fill()
      ring(c, u, v, s * 1.22, side > 0 ? '#46e7ff42' : '#ff24673a')
    }
    c.restore()
  }
  for (const amp of g.speakers) {
    const [x, y] = world.project(amp)
    if (x < -100 || x > w + 100 || y < -40 || y > h + 160) continue
    c.save()
    c.translate(x, y)
    c.scale(s / 28, s / 28)
    if (amp.hp <= 0) {
      c.translate(-3, 1)
      c.rotate(0.13)
      c.fillStyle = ink
      c.fillRect(-32, -13, 62, 15)
      for (let j = 0; j < 4; j++) ring(c, -22 + j * 14, -6, 3, '#b3a5ab')
    } else {
      c.fillStyle = '#59456d'
      c.fillRect(-27, -89, 54, 87)
      c.fillStyle = amp.flash > t ? milk : ink
      c.fillRect(-29, -84, 58, 87)
      c.fillStyle = '#3a3149'
      c.fillRect(-25, -80, 50, 78)
      for (const [dy, r] of [
        [-60, 15],
        [-22, 19],
      ]) {
        ring(c, 0, dy, r, ink, '#958597')
        ring(c, 0, dy, r * 0.72, '#39324d', g.phase === 'concert' ? pink : '#706278')
        ring(c, 0, dy, r * (0.37 + 0.12 * Math.sin(t * 10)), ink, '#5b506b')
      }
      if (g.phase === 'concert') {
        c.fillStyle = ink
        c.fillRect(-39, -103, 78, 11)
        c.fillStyle = pink
        c.fillRect(-36, -100, (72 * amp.hp) / amp.max, 5)
      }
    }
    c.restore()
  }
  for (const d of g.warnings) {
    const [x, y] = world.project(d)
    c.save()
    c.translate(x, y)
    c.scale(1, sin)
    ring(c, 0, 0, d.r * s, '#ff114455', pink, 4)
    ring(c, 0, 0, d.r * s * (1 - (d.end - t) / 1.35), '#ff143133', milk, 2)
    c.restore()
    title(c, '!', x, y, s * 1.4, pink)
  }
  if (['david', 'rafa', 'migue', 'javier'].includes(p.look)) {
    const a = p.dir + (p.look === 'migue' ? Math.PI : 0)
    const [x, y] = world.project({ x: p.x + Math.cos(a) * 2, z: p.z + Math.sin(a) * 2 })
    const [dx, dz] = screenVector(Math.cos(a), Math.sin(a))
    c.save()
    c.translate(x, y)
    c.rotate(Math.atan2(dz * sin, dx))
    c.beginPath()
    c.moveTo(-6, -8)
    c.lineTo(4, 0)
    c.lineTo(-6, 8)
    c.strokeStyle = ink
    c.lineWidth = 7
    c.stroke()
    c.strokeStyle = yellow
    c.lineWidth = 3
    c.stroke()
    c.restore()
  }
}
function drawShots(world, g) {
  const { ctx: c, scale: s } = world
  for (const b of g.shots) {
    const [x, y] = world.project(b)
    c.save()
    c.translate(x, y - s * (b.id === 'migue' ? 0.18 : (b.height ?? 1.13)))
    c.scale(s / 26, s / 26)
    c.lineWidth = 2.2
    c.strokeStyle = ink
    if (b.id === 'tu' || b.id === 'david') {
      const [dx, dz] = screenVector(Math.cos(b.a), Math.sin(b.a))
      c.rotate(Math.atan2(dz * sin, dx))
      c.fillStyle = b.id === 'tu' ? mint : yellow
      c.fillRect(-16, -4, 12, 8)
      c.fillRect(-25, -2, 6, 4)
      c.fillRect(-7, -8, 16, 16)
      c.strokeRect(-7, -8, 16, 16)
      c.fillStyle = 'white'
      c.fillRect(-3, -4, 6, 6)
    } else if (b.id === 'migue') {
      c.fillStyle = ink
      c.fillRect(-16, -10, 32, 20)
      c.fillStyle = milk
      for (const x of [-12, 2]) {
        c.fillRect(x, -7, 8, 15)
        c.fillRect(x, -13, 8, 4)
      }
    } else if (b.id === 'javier') {
      c.rotate(g.t * 9)
      ring(c, 0, 0, 16, '#eb7021', ink, 2.4)
      ring(c, 0, 0, 13, yellow)
      for (let i = 0; i < 5; i++) {
        c.rotate(tau / 5)
        ring(c, 7, 0, 3.8, '#e23038')
      }
    } else if (b.id === 'pepe') {
      ring(c, 0, 0, 11, '#ff8311', ink, 2.6)
      ring(c, 3, -10, 4, '#47ce51', ink, 1)
    } else if (b.id === 'nico') {
      const [dx, dz] = screenVector(Math.cos(b.a), Math.sin(b.a))
      c.rotate(Math.atan2(dz * sin, dx))
      c.beginPath()
      c.moveTo(-23, 0)
      c.lineTo(10, 0)
      c.lineTo(-1, -7)
      c.lineTo(-1, 7)
      c.lineTo(10, 0)
      c.stroke()
      c.fillStyle = milk
      c.fill()
    } else {
      c.rotate(g.t * 9)
      ring(c, 0, 0, 14, milk, ink, 2.5)
      ring(c, 0, 0, 5, ink)
      for (let i = 0; i < 5; i++) {
        c.rotate(tau / 5)
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(11, 0)
        c.stroke()
        ring(c, 11, 0, 3.3, ink)
      }
    }
    c.restore()
  }
}

export function drawGame(world, g) {
  const { w, h, ctx: c, scale: s } = world
  const p = g.hero,
    t = g.t
  world.draw(p)
  c.clearRect(0, 0, w, h)
  const project = (a) => world.project(a)
  const visible = (x, y) => x > -130 && x < w + 130 && y > -70 && y < h + 170
  c.lineJoin = c.lineCap = 'round'
  if (g.route.length) {
    c.save()
    c.beginPath()
    for (const point of g.route) c.lineTo(...project(point))
    c.setLineDash([s * 0.46, s * 0.49])
    c.lineDashOffset = -t * s * 1.6
    c.lineWidth = 7
    c.strokeStyle = '#302240bb'
    c.stroke()
    c.lineWidth = 3.5
    c.strokeStyle = yellow
    c.stroke()
    c.restore()
  }
  for (const a of g.sites) {
    if (a.used) continue
    const [x, y] = project(a)
    if (!visible(x, y)) continue
    c.save()
    c.translate(x, y)
    c.scale(1, 0.8)
    ring(c, 0, 0, s * (a.radius ?? 2.15), '#ffec783b', yellow, 3)
    c.restore()
    const offset = Math.sin(t * 4) * 4
    title(c, a.name, x, y - s * 2 + offset, Math.max(20, s * 0.82))
    burst(c, x, y - s * 0.65 + offset, s * 0.8, 7, yellow)
    title(c, '+', x, y - s * 0.37 + offset, s * 0.91, milk)
  }
  for (const d of g.drops) {
    const [x, y] = project(d)
    if (!visible(x, y) || world.behindRoof(d)) continue
    c.save()
    c.translate(x, y)
    c.rotate(-0.43)
    c.scale(s / 26, s / 26)
    ring(c, 0, 0, 14, '#5fffee37')
    c.translate(0, -5 + Math.sin((t - d.at) * 5) * 2)
    c.fillStyle = mint
    c.strokeStyle = ink
    c.lineWidth = 2
    c.fillRect(-6, -8, 12, 17)
    c.strokeRect(-6, -8, 12, 17)
    c.fillStyle = '#129690'
    c.fillRect(1, -6, 4, 14)
    c.fillStyle = 'white'
    c.fillRect(-4, -6, 7, 3)
    c.fillStyle = ink
    c.fillRect(-6, 3, 12, 2)
    c.restore()
  }
  const actors = []
  if (g.phase) streetScene(world, g, actors)
  for (const a of [...g.mobs, p]) {
    const [x, y] = project(a)
    if (!visible(x, y)) continue
    const size = a === p ? 1.19 : enemies[a.kind].size
    const scale = s * size
    const hidden = a !== p && world.behindRoof(a)
    if (hidden && distance(p, a) > 5) continue
    actors.push({ a, x, y, scale, hidden })
    if (hidden) continue
    c.fillStyle = '#27163070'
    c.beginPath()
    c.ellipse(x, y, scale * 0.81, scale * 0.36, 0, 0, tau)
    c.fill()
    if (a === p) {
      c.save()
      c.translate(x, y)
      c.scale(1, 0.57)
      ring(c, 0, 0, 1.04 * s, '#feda2755', ink, 6)
      ring(c, 0, 0, 1.04 * s, null, yellow, 3.8)
      c.restore()
    }
    if (a.warning) {
      c.save()
      c.globalAlpha = 0.6 + 0.35 * Math.sin(t * 27)
      soundWave(c, x, y, (a.kind === 'roto' ? 3.8 : 9) * s, a.dir, a.kind === 'roto' ? Math.PI : 0.11, pink)
      c.restore()
    }
  }
  for (const f of g.fx) {
    const k = (t - f.at) / f.life,
      [x, y] = project(f)
    c.save()
    c.globalAlpha = 1 - k * k
    if (f.type === 'spark') {
      const [tx, ty] = project({ x: f.tx, z: f.tz })
      c.beginPath()
      c.moveTo(x, y - s)
      c.lineTo(x * 0.6 + tx * 0.4, (y + ty) * 0.5 - s * 1.35)
      c.lineTo(x * 0.4 + tx * 0.6, (y + ty) * 0.5 - s * 0.66)
      c.lineTo(tx, ty - s)
      c.lineWidth = 7
      c.strokeStyle = ink
      c.stroke()
      c.lineWidth = 4
      c.strokeStyle = mint
      c.stroke()
    }
    if (f.type === 'trail') ring(c, x, y - s, s * 0.6, '#ffe54377')
    if (f.type === 'cone') soundWave(c, x, y - s * 0.95, s * f.reach * (0.2 + 0.8 * k), f.a, f.arc, yellow)
    if (f.type === 'pulse' || f.type === 'bass')
      soundWave(c, x, y, s * f.r * k, 0, Math.PI, f.type === 'pulse' ? mint : pink)
    c.restore()
  }
  for (const { a, x, y, scale, hidden, alpha, child } of actors.sort((a, b) =>
    a.a === p ? 1 : b.a === p ? -1 : a.y - b.y,
  )) {
    const hero = a === p
    const img = !child && sprite(a.look ?? a.kind, t + (a.offset || 0), !a.idle && (!hero || a.moving))
    c.save()
    c.translate(x, y)
    if (alpha != null) c.globalAlpha = alpha
    if (hidden) c.globalAlpha = 0.35
    if (hero && !world.light) {
      c.shadowColor = '#ffed87'
      c.shadowBlur = 6
    }
    const [dir] = screenVector(Math.cos(a.dir), Math.sin(a.dir))
    if (dir < 0) c.scale(-1, 1)
    if (hero && t < g.hurtEnd && Math.sin(t * 38) > 0) c.globalAlpha = 0.81
    if (a.flash > t && !world.light) c.filter = 'brightness(1.7)'
    const unit = scale / 41
    if (child) {
      c.scale(unit, unit)
      ring(c, 0, -38, 17, ['#f54c50', '#639ed3', '#f8c240'][Math.floor(a.offset * 4) % 3], ink, 3)
      ring(c, 0, -70, 27, '#f8b679', ink, 3)
      ring(c, 0, -83, 24, '#6a3d32', ink, 3)
      ring(c, 12, -62, 3, ink)
      ring(c, -3, -62, 3, ink)
      ring(c, 9, -49, 4, ink)
      c.lineWidth = 9
      c.strokeStyle = ink
      for (const k of [-1, 1]) {
        c.beginPath()
        c.moveTo(6 * k, -22)
        c.lineTo((9 + Math.sin(t * 19) * 9) * k, -4)
        c.stroke()
      }
    } else c.drawImage(img, -72 * unit, -129 * unit, 144 * unit, 132 * unit)
    c.restore()
    if (hero) {
      const offset = y - 3.5 * scale + Math.sin(t * 5) * 3
      c.beginPath()
      c.moveTo(x - 9, offset)
      c.lineTo(x + 9, offset)
      c.lineTo(x, offset + 9)
      c.closePath()
      c.lineWidth = 4
      c.strokeStyle = ink
      c.stroke()
      c.fillStyle = yellow
      c.fill()
    } else if (a.warning) title(c, '!', x, y - scale * 3, scale * 1.1, pink)
    else if (a.hp < a.max) {
      c.fillStyle = ink
      c.fillRect(x - scale * 0.57, y - scale * 3.1, scale * 1.14, 6)
      c.fillStyle = pink
      c.fillRect(x - scale * 0.57 + 1, y - scale * 3.1 + 1, ((scale * 1.14 - 2) * a.hp) / a.max, 4)
    }
  }
  if (g.phase) drawShots(world, g)
  for (const b of g.missiles) {
    const [x, y] = project(b)
    c.save()
    c.translate(x, y - s)
    c.rotate(t * 10)
    ring(c, 0, 0, s * 0.56, '#fe235b99', '#fe235b', 2.5)
    c.fillStyle = yellow
    c.fillRect(-8, -11, 16, 22)
    c.strokeStyle = ink
    c.lineWidth = 3
    c.strokeRect(-8, -11, 16, 22)
    c.strokeRect(8, -6, 6, 12)
    c.fillStyle = milk
    c.fillRect(-9, -12, 18, 6)
    c.restore()
  }
  for (const d of g.discs) {
    const [x, y] = project(d)
    c.save()
    c.translate(x, y - s * 0.93)
    ring(c, 0, 0, s * 0.65, ink, milk, 2)
    ring(c, 0, 0, s * 0.47, null, '#5c526b')
    ring(c, 0, 0, s * 0.27, pink)
    ring(c, 0, 0, s * 0.09, milk)
    c.beginPath()
    c.arc(0, 0, s * 0.47, t * 11, t * 11 + 0.68)
    c.strokeStyle = milk
    c.stroke()
    c.restore()
  }
  for (const f of g.fx) {
    const k = (t - f.at) / f.life,
      [x, y] = project(f)
    c.save()
    c.globalAlpha = Math.min(1, (1 - k) * 2)
    if (f.type === 'pop' || f.type === 'hit') {
      c.translate(x, y - s * (1.4 + k))
      c.rotate(-0.19)
      burst(c, 0, 0, s * (f.big ? 1.58 : 0.72) * Math.sin(Math.PI * k), 9, f.type === 'hit' ? milk : yellow)
      if (f.big) title(c, '¡PAM!', 0, 9, s * 1.56, pink)
    }
    if (f.text)
      title(c, f.text, x, y - s * (2.94 + 2 * k), Math.max(24, s), f.type === 'damage' ? pink : mint)
    c.restore()
  }
  if (t < g.flashEnd) {
    const grad = c.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, Math.max(w, h) * 0.6)
    grad.addColorStop(0, '#ff143000')
    grad.addColorStop(1, '#ff1430ac')
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
  }
}

const mapWidth = east - west,
  mapHeight = south - north
function paper() {
  const sheet = document.createElement('canvas')
  sheet.width = mapWidth * 3
  sheet.height = mapHeight * 3
  const c = sheet.getContext('2d')
  c.scale(3, 3)
  c.translate(-west, -north)
  c.fillStyle = '#50455b'
  c.fillRect(west, north, mapWidth, mapHeight)
  for (const { p } of city.roads) {
    c.beginPath()
    line(c, p, false)
    c.strokeStyle = '#8c7781'
    c.lineWidth = 3
    c.stroke()
  }
  for (const b of [...city.blocks, ...city.cars, footprint]) {
    c.beginPath()
    line(c, b.p)
    c.fillStyle = b.church ? yellow : b.civic ? '#465875' : b.style != null ? '#ffc77d' : '#262239'
    c.fill()
    c.lineWidth = 0.25
    c.strokeStyle = '#18152a'
    c.stroke()
  }
  return sheet
}
let chart
export function drawMap(canvas, g, full = false) {
  chart ??= paper()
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
  if (g.phase) {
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
      ctx.font = '800 16px "Barlow Condensed"'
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
