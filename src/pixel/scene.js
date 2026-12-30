import { corb, rescue, stage, onPlaza, campanar, mic, amps, landingZone, drumSeat } from '../locations.js'
import { enemies, distance } from '../game.js'
import { ids } from '../crew.js'
import { screenVector, sin } from '../world.js'
import { pixelSprite, twice, item, undead, W, H, footX, footY } from './sprites.js'
import { lightAt } from './lights.js'
import { figureScale, fat, sizeOf, stageFraming } from './scale.js'

const night = '#0b0a1a',
  milk = '#fffbe6',
  gold = '#fdcf6b',
  red = '#ff3b4e',
  mint = '#5fe0c6',
  pink = '#ec5a8f'
const party = [red, gold, mint, milk, '#9a84b8']
const warm = [1, 0.72, 0.42],
  cold = [0.3, 0.95, 0.85],
  hot = [1, 0.16, 0.2]

// Everything below is measured in art pixels: one unit is one block on the screen.
// `low` is a layer under the characters, where the look has one.
// `e` is the size of the smallest mark.
let c, low, rig, world, ground, scale, e
let casting = false
function open(w) {
  world = w
  rig = w.rig
  c = w.ctx
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalAlpha = 1
  c.imageSmoothingEnabled = false
  c.clearRect(0, 0, rig.cols, rig.rows)
  low = rig.floor ?? c
  rig.wipe?.()
  ground = w.stop ? Math.sin(w.stop.tilt) : sin
  scale = figureScale(metre())
  e = fat(metre())
}
const at = (x, y, z) => rig.dot(world.place(x, y, z))
const depth = (p) => at(p.x, 0, p.z)[1]
// Art pixels in a metre.
const metre = () => (world.view.zoom * world.lens[0]) / (world.view.right - world.view.left) / rig.block
const px = (tone, x, y, w = 1, h = 1) => {
  c.fillStyle = tone
  c.fillRect(Math.round(x), Math.round(y), w, h)
}
function ring(tone, x, z, r, { dash = 0, thick = 1, turn = 0, y = 0 } = {}) {
  const [cx, cy] = at(x, y, z),
    rx = r * metre(),
    ry = rx * ground
  const n = Math.ceil(rx * 7)
  low.fillStyle = tone
  thick *= e
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    if (dash && ((a + turn) * dash) % 1 > 0.6) continue
    low.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), thick, thick)
  }
}
// Flat and see-through. In dots it would crawl over the ground at each step.
function disc(tone, x, z, r, sparse = false) {
  if (r <= 0) return
  const [cx, cy] = at(x, 0, z),
    rx = r * metre(),
    ry = rx * ground
  low.fillStyle = tone
  low.globalAlpha = sparse ? 0.24 : 0.46
  for (let y = -Math.floor(ry); y <= ry; y++) {
    const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)))
    low.fillRect(cx - w, cy + y, 2 * w + 1, 1)
  }
  low.globalAlpha = 1
}
function arc(tone, x, z, r, aim, half, thick = 2) {
  const n = Math.ceil(r * half * 2 * metre() * 1.4)
  c.fillStyle = tone
  thick *= e
  for (let i = 0; i <= n; i++) {
    const a = aim - half + (2 * half * i) / n
    const [u, v] = at(x + Math.cos(a) * r, 0.7, z + Math.sin(a) * r)
    c.fillRect(u, v, thick, thick)
  }
}
function stripe(tone, x, z, aim, long, thick, every = 1) {
  const n = Math.ceil(long * metre())
  c.fillStyle = tone
  thick *= e
  for (let i = 0; i < n; i += every) {
    const k = (i / n) * long
    const [u, v] = at(x + Math.cos(aim) * k, 0, z + Math.sin(aim) * k)
    c.fillRect(u - (thick >> 1), v - (thick >> 1), thick, thick)
  }
}

// Text without grey edges: the font is drawn once, cut at half coverage and outlined.
// Font, size at which one of its pixels is one art pixel, height of the sheet, line of the feet.
const texts = new Map(),
  hands = [
    ['"Jersey 10"', 1400 / 75, 22, 16],
    ['"Jersey 15"', 1350 / 50, 32, 23],
  ]
function glyphs(text, tone, edge) {
  const [family, unit, high, foot] = hands[e - 1]
  const key = [e, text, tone, edge].join('|')
  if (texts.has(key)) return texts.get(key)
  const k = document.createElement('canvas'),
    g = k.getContext('2d', { willReadFrequently: true })
  const font = unit + 'px ' + family
  g.font = font
  k.width = Math.ceil(g.measureText(text).width) + 4
  k.height = high
  g.font = font
  g.fillText(text, 2, foot)
  const alpha = g.getImageData(0, 0, k.width, k.height).data
  g.clearRect(0, 0, k.width, k.height)
  const each = (paint) => {
    for (let i = 3, n = 0; i < alpha.length; i += 4, n++)
      if (alpha[i] > 120) paint(n % k.width, Math.floor(n / k.width))
  }
  if (edge) {
    g.fillStyle = edge
    each((x, y) => g.fillRect(x - 1, y - 1, 3, 4))
  }
  g.fillStyle = tone
  each((x, y) => g.fillRect(x, y, 1, 1))
  if (texts.size > 250) texts.clear()
  if (document.fonts.check(font)) texts.set(key, k)
  return k
}
function text(words, x, y, tone = milk, edge = night) {
  const k = glyphs(words, tone, edge)
  c.drawImage(k, Math.round(x - k.width / 2), Math.round(y - k.height / 2))
}
// A little window with a name, standing on (x, y).
function sign(words, x, y) {
  const k = glyphs(words, milk),
    w = k.width + 6,
    h = e > 1 ? 25 : 17
  const a = Math.round(x - w / 2),
    b = Math.round(y - h)
  px(night, a - 1, b, w + 2, h)
  px(night, a, b - 1, w, h + 2)
  px(gold, a, b, w, h)
  px('#1f1c3f', a + 1, b + 1, w - 2, h - 2)
  c.drawImage(k, a + 3, b - (e > 1 ? 4 : 3))
}
function put(name, x, y, z, flip = false) {
  const [u, v] = at(x, y, z)
  const s = item(name)
  const k = Math.max(0.68, scale)
  if (rig.item && casting) return rig.item(s, u, v, x, z, at(x, 0, z)[1], k)
  const width = Math.round(s.width * k),
    height = Math.round(s.height * k)
  c.save()
  c.translate(u, v)
  if (flip) c.scale(-1, 1)
  c.drawImage(s, -Math.floor(width / 2), -Math.floor(height / 2), width, height)
  c.restore()
}

const whites = new Map()
function flash(s, tone = milk) {
  if (!whites.has(s)) {
    const k = document.createElement('canvas')
    k.width = s.width
    k.height = s.height
    const g = k.getContext('2d')
    g.drawImage(s, 0, 0)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = tone
    g.fillRect(0, 0, k.width, k.height)
    whites.set(s, k)
  }
  return whites.get(s)
}
const level = (x, z) => {
  const l = lightAt(rig.lights, x, z)
  return l > 0.55 ? 0 : l > 0.16 ? 1 : 2
}
const walk = (t, fast = 8) => Math.floor(t * fast) & 3
function actor(
  kind,
  x,
  z,
  {
    y = 0,
    right = true,
    frame = 0,
    shade = level(x, z),
    pose = '',
    white,
    big = sizeOf(kind),
    hop = 0,
    alpha = 1,
    hidden,
  } = {},
) {
  const [u, v] = at(x, y, z)
  const k = scale * big
  if (u < -40 * k || u > rig.cols + 40 * k || v < -8 || v > rig.rows + 48 * k) return [u, v]
  let s = pixelSprite(kind, frame, white ? 0 : shade, pose)
  // Whoever is drawn bigger comes from the doubled drawing, which has finer corners.
  if (k > 1.2 && s.height < 60) s = twice(s)
  const boss = s.height > 60 ? 2 : 1
  big = k / boss
  if (white && !rig.actor) s = flash(s)
  // Shadow
  const rx = 9 * k
  low.fillStyle = night
  low.globalAlpha = 0.5 * alpha
  if (pose !== 'back' && !y)
    for (let i = -2; i <= 2; i++) {
      const w = rx - Math.abs(i) * (i % 2 ? 2 : 2.5)
      low.fillRect(Math.round(u - w), v + Math.round(i * k), Math.round(w * 2), Math.ceil(k))
    }
  low.globalAlpha = 1
  if (rig.actor) {
    rig.actor(s, u, v - Math.round(hop), {
      ...{ x, y, z, right, big, white, alpha },
      foot: v,
      dim: hidden ? 0.4 : 1,
      eyes: undead(kind),
    })
    return [u, v - Math.round(hop), s, big]
  }
  c.globalAlpha = alpha < 0.5 ? 0.5 : 1
  c.save()
  c.translate(u, v - Math.round(hop))
  c.scale(right ? big : -big, big)
  c.drawImage(s, -footX * boss, -footY * boss)
  c.restore()
  c.globalAlpha = 1
  return [u, v - Math.round(hop)]
}
const right = (dir) => screenVector(Math.cos(dir), Math.sin(dir))[0] >= -0.05

let towers
function amp(broken) {
  towers ??= [false, true].map((bad) => {
    const k = document.createElement('canvas')
    k.width = 24
    k.height = 38
    const g = k.getContext('2d')
    const R = (tone, x, y, w, h) => {
      g.fillStyle = tone
      g.fillRect(x, y, w, h)
    }
    R(night, 0, 0, 24, 38)
    R('#2b2a57', 1, 1, 22, 36)
    R('#3a3c73', 1, 1, 22, 2)
    R('#1f1c3f', 3, 4, 18, 31)
    for (const [y, r] of [
      [9, 4],
      [24, 8],
    ])
      for (let v = -r; v <= r; v++)
        for (let u = -r; u <= r; u++) {
          const d = Math.hypot(u, v)
          if (d < r + 0.3)
            R(
              d > r - 1.1 ? '#6f7fb0' : d < r * 0.32 ? '#97a9cc' : v < 0 ? '#15132b' : '#2b2a57',
              12 + u,
              y + v,
              1,
              1,
            )
        }
    R(red, 18, 34, 2, 1)
    if (bad) {
      g.clearRect(0, 0, 24, 9)
      for (let i = 0; i < 24; i++)
        (R(night, i, 9 + ((i * 7) % 5), 1, 3), g.clearRect(i, 8, 1, 1 + ((i * 7) % 5)))
      for (const [x, y] of [
        [8, 20],
        [14, 26],
        [10, 29],
        [17, 22],
      ])
        (R(gold, x, y, 2, 1), R(red, x + 1, y + 1, 2, 1))
    }
    return k
  })
  return towers[broken ? 1 : 0]
}
function speaker(x, z, { broken, white, t = 0, live } = {}) {
  const [u, v] = at(x, 0, z)
  let s = amp(broken)
  if (white && !rig.actor) s = flash(s)
  const beat = live && !broken && Math.sin(t * 20) > 0.3 ? 1 : 0
  if (rig.actor) rig.actor(s, u, v - beat, { x, z, white, ax: 12, ay: 36, big: scale })
  else c.drawImage(s, u - 12 * scale, v - 36 * scale - beat, 24 * scale, 38 * scale)
  if (broken)
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.7 + i / 4) % 1
      px(
        k < 0.4 ? '#6f7fb0' : '#3a3c73',
        u + (Math.sin(i * 5 + t) - 1) * 4 * e,
        v - 26 * scale - k * 22 * e,
        3 * e,
        3 * e,
      )
    }
}

function boom(f, k) {
  const dt = k * f.life,
    n = f.big ? 22 : 11
  const modern = !!rig.actor
  if (k < (modern ? 0.16 : 0.3)) {
    const [u, v] = at(f.x, 1.1, f.z),
      r = Math.round((f.big ? 15 : 9) * e * (modern ? 0.7 : 1) * (0.6 + k * 2))
    for (let i = -r; i <= r; i++) {
      const w = Math.floor(Math.sqrt(r * r - i * i))
      px(k < 0.12 ? milk : gold, u - w, v + i, w * 2, 1)
    }
  }
  // There it is the zombie itself that falls apart.
  if (modern && !f.big) return
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + f.x,
      s = 2.6 + ((i * 7) % 5) * 0.8,
      y = 1.2 + dt * (6.6 + (i % 3) * 1.6) - 14 * dt * dt
    if (y < 0) continue
    const [u, v] = at(f.x + Math.cos(a) * s * dt, y, f.z + Math.sin(a) * s * dt)
    px(party[i % 5], u, v, (i % 3 ? 2 : 3) * e, 2 * e)
  }
}

export function drawGame(w, g) {
  const p = g.hero,
    t = g.t
  if (g.phase && g.phase !== 'practice' && w.w < w.h) {
    const [side] = screenVector(stage.x - p.x, stage.z - p.z)
    const { zoom, pan } = stageFraming(w.w, w.baseScale, distance(stage, p), side)
    w.draw(p, null, zoom, pan)
  } else w.draw(p)
  open(w)
  rig.begin()
  // The hero carries a light, and so does everything you have to look at.
  rig.light(p.x, 2.4, p.z, 8.5, warm, 0.62)
  const seen = (a, pad = 5) => {
    const [x, y] = w.place(a.x, 0, a.z),
      m = pad * w.scale
    return x > -m && x < w.w + m && y > -m && y < w.h + m
  }
  for (const a of g.sites) if (!a.used && seen(a, 8)) rig.light(a.x, 1.6, a.z, 7, [1, 0.8, 0.3], 1.2)
  for (const d of g.warnings ?? []) rig.light(d.x, 1, d.z, d.r * 2, hot, 1.6)
  for (const f of g.fx) {
    const k = 1 - (t - f.at) / f.life
    if (f.type === 'pop' && f.big) rig.light(f.x, 1.5, f.z, 9, warm, 2 * k)
    if (f.type === 'pulse') rig.light(f.x, 1.5, f.z, f.r * 1.4, cold, 1.5 * k)
    if (f.type === 'bass') rig.light(f.x, 1.5, f.z, f.r * 1.4, hot, 1.5 * k)
    if (f.type === 'cone')
      rig.light(f.x + Math.cos(f.a) * 2, 1.5, f.z + Math.sin(f.a) * 2, f.reach * 1.1, warm, 0.7 * k)
  }
  const show = seen(stage, 10)
  if (show) {
    beams(t)
    if (g.leap) rig.light(landingZone.x, 1, landingZone.z, 5, hot, 1.8)
    rig.light(stage.x - 1, 4, stage.z, 8, warm, 0.95)
  }
  if (rig.watch) glows(g, seen)
  rig.render(t)
  rig.watch?.(g, api)
  c = low

  if (g.route.length) trail(g.route, t)
  const later = [],
    cast = []
  for (const a of g.sites) {
    if (a.used || !seen(a)) continue
    disc(gold, a.x, a.z, a.radius ?? 2.15, true)
    ring(gold, a.x, a.z, a.radius ?? 2.15, { dash: 2, turn: t * 0.5 })
    later.push(() => {
      const y = 1.5 + Math.round(Math.sin(t * 3) * 2) / 9
      put('star', a.x, y, a.z)
      sign(a.name, ...lift(at(a.x, y, a.z), 9))
    })
  }
  for (const a of g.mobs) {
    if (!a.warning || !seen(a, 9)) continue
    const fill = 1 - (a.warning.end - t) / a.warning.windup
    const radius = a.warning.radius
    if (radius) {
      disc(red, a.x, a.z, radius, true)
      disc(red, a.x, a.z, radius * fill)
      ring(red, a.x, a.z, radius, { thick: 2 })
    } else {
      stripe('#96343b', a.x, a.z, a.warning.aim, 9, 5, 3)
      stripe(red, a.x, a.z, a.warning.aim, 9 * fill, 5, 2)
    }
  }
  if (show) band(t, g.phase ? g.frontman : mic)
  if (g.phase) street(g, cast, later, seen)
  ring(gold, p.x, p.z, 0.76, { dash: 1.27, turn: t })
  for (const d of g.drops) {
    if (!seen(d, 1)) continue
    const hop = Math.max(0, 1 - (t - d.at) * 2.4)
    cast.push([
      depth(d),
      () => put((t * 5 + d.x) & 2 ? 'band' : 'band2', d.x, 0.5 + Math.abs(Math.sin(hop * 5)) * hop, d.z),
    ])
  }
  for (const a of g.mobs) {
    if (!seen(a, 3)) continue
    const roof = w.behindRoof(a),
      d = distance(a, p)
    if (roof && d > 5) continue
    cast.push([
      depth(a),
      () => {
        const shake = a.warning ? ((t * 30) & 1 ? 0.06 : -0.06) : 0
        const facing = right(a.dir)
        const [, , s, big] = actor(a.kind, a.x + shake, a.z, {
          right: facing,
          hidden: roof,
          frame: a.warning ? 1 : walk(t + a.offset, 6),
          white: a.flash > t,
          shade: roof ? 2 : Math.min(level(a.x, a.z), d < 7 ? 1 : 2),
        })
        rig.note?.(a, s, facing, big)
      },
    ])
  }
  const blink = t < g.hurtEnd && Math.sin(t * 38) > 0
  cast.push([
    depth(p),
    () => {
      if (rig.actor) for (const f of g.fx) if (f.type === 'trail') ghost(p, f, 1 - (t - f.at) / f.life)
      actor(p.look ?? 'hero', p.x, p.z, {
        right: right(p.dir),
        frame: p.moving ? walk(t, 10) : 0,
        shade: 0,
        white: blink,
      })
      const [u, v] = at(p.x, 0, p.z),
        n = 1 + 3 * e,
        y = v - Math.round(40 * scale) - 3 - n + ((t * 3) & 1)
      for (let i = 0; i <= n; i++) px(night, u - n + i - 1, y + i - 1, 2 * (n - i) + 3, 3)
      for (let i = 0; i <= n; i++) px(gold, u - n + i, y + i, 2 * (n - i) + 1, 1)
    },
  ])
  cast.sort((a, b) => a[0] - b[0])
  c = w.ctx
  casting = true
  for (const [, paint] of cast) paint()
  casting = false

  rig.trails?.(g, t, e)
  for (const f of g.fx) effect(f, (t - f.at) / f.life, t)
  for (const b of g.shots ?? []) shot(b, t)
  for (const b of g.missiles) put((t * 12 + b.x) & 1 ? 'mug' : 'mug2', b.x, 1.4, b.z, (t * 6) & 1)
  for (const d of g.discs) put('vinyl', d.x, 1.05, d.z, (t * 14) & 1)
  rig.after?.(g, t)
  for (const paint of later) paint()
  for (const a of [...g.mobs, ...(g.phase === 'concert' ? g.speakers : [])]) {
    if (a.hp <= 0 || (a.hp >= a.max && a.kind !== 'robe') || !seen(a, 2) || w.behindRoof(a)) continue
    const [u, v] = at(a.x, 0, a.z),
      n = (a.kind === 'boss' || a.kind === 'robe' ? 34 : a.kind === 'amp' ? 20 : 14) * e,
      y = v - Math.round(40 * scale * sizeOf(a.kind)) - 3
    px(night, u - n / 2 - 1, y - 1, n + 2, e + 3)
    px('#451a33', u - n / 2, y, n, e + 1)
    px(a.kind ? red : gold, u - n / 2, y, Math.max(1, Math.round((n * a.hp) / a.max)), e + 1)
  }
  for (const f of g.fx) {
    if (!f.text) continue
    const k = (t - f.at) / f.life
    if (k > 0.8 && (t * 20) & 1) continue
    const [u, v] = at(f.x, 0, f.z)
    text(
      f.text,
      u,
      v - 41 * scale - 6 * e - k * 16 * e,
      f.type === 'damage' ? red : mint,
      f.type === 'damage' ? milk : night,
    )
  }
  if (t < g.flashEnd) {
    c.fillStyle = red
    for (let i = 0; i < 9; i++) {
      const step = i < 4 ? 1 : i < 7 ? 2 : 4
      const [w, h] = [rig.cols / e, rig.rows / e]
      const mark = (x, y) => c.fillRect(x * e, y * e, e, e)
      for (let x = i % step; x < w; x += step) (mark(x, i), mark(x, h - 1 - i))
      for (let y = i % step; y < h; y += step) (mark(i, y), mark(w - 1 - i, y))
    }
  }
}
// What the modern look needs to draw its own things on top.
const api = { at: (...p) => at(...p), px: (tone, x, y, w = e, h = e) => px(tone, x, y, w, h) }
// Shots, prizes and the nearest eyes light the street around them.
function glows(g, seen) {
  const near = (list, n) => list.filter((a) => seen(a, 2)).slice(0, n)
  for (const b of near([...(g.shots ?? []), ...g.missiles, ...g.discs], 7))
    rig.light(b.x, 1.3, b.z, 3.6, b.id === 'tu' && !b.hot ? cold : warm, 0.85)
  for (const d of near(g.drops, 7)) rig.light(d.x, 0.6, d.z, 2.3, cold, 0.55)
  for (const f of g.fx)
    if (f.type === 'hit') rig.light(f.x, 1.4, f.z, 3.4, warm, 1.3 * (1 - (g.t - f.at) / f.life))
}
function ghost(p, f, k) {
  const [u, v] = at(f.x, 0, f.z)
  rig.actor(pixelSprite(p.look ?? 'hero', 1), u, v, {
    x: f.x,
    z: f.z,
    right: right(p.dir),
    alpha: 0.1 + 0.5 * k,
    mode: 3,
    big: scale,
    tone: [0.05 + 0.2 * k, 0.25 + 0.45 * k, 0.35 + 0.35 * k],
  })
}
const lift = ([x, y], n) => [x, y - n]

function trail(route, t) {
  const gap = 1.1
  let far = 0,
    count = 0
  for (let i = 1; i < route.length && count < 110; i++) {
    const a = route[i - 1],
      b = route[i],
      d = distance(a, b)
    for (let k = -((far + t * 1.6) % gap); k < d; k += gap) {
      if (k < 0 || far + k < 1.3) continue
      const [u, v] = at(a.x + ((b.x - a.x) * k) / d, 0, a.z + ((b.z - a.z) * k) / d)
      px(night, u - 2 * e, v - e, 5 * e, 4 * e)
      px(gold, u - e, v, 3 * e, 2 * e)
      count++
    }
    far += d
  }
}
function effect(f, k, t) {
  // The controller flashes once per volley, in the actual direction of its first shot.
  if (f.type === 'shot' && f.a != null && !rig.quiet && k < 0.8) {
    const [u, v] = at(f.x + Math.cos(f.a) * 1.1, 1.05, f.z + Math.sin(f.a) * 1.1)
    const r = (k < 0.3 ? 4 : k < 0.55 ? 3 : 2) * e
    const tone = f.hot ? '#f5a34a' : mint
    px(tone, u - r, v, r * 2 + e, e)
    px(tone, u, v - r, e, r * 2 + e)
    px(f.hot ? gold : milk, u - e, v - e, 3 * e, 3 * e)
    px(milk, u, v, e, e)
  }
  // Three chips fly back towards the street when a wall stops a shot.
  if (f.type === 'chips' && !rig.quiet) {
    for (let i = -1; i <= 1; i++) {
      const a = f.a + i * 0.87,
        d = k * (i ? 0.73 : 0.48)
      const [u, v] = at(f.x - Math.cos(a) * d, 1.05 + k * (1.7 + i * 0.55 - 2 * k), f.z - Math.sin(a) * d)
      const s = k < 0.4 ? e * 2 : e
      px(k < 0.25 ? milk : i ? gold : '#f5a34a', u, v, s, s)
    }
  }
  if (f.type === 'cone') {
    const r = f.reach * (0.25 + 0.75 * k)
    for (let i = 0; i < 4; i++) {
      if (r - i * 0.75 < 0.5) continue
      arc(
        i % 2 ? milk : i ? '#f5a34a' : gold,
        f.x,
        f.z,
        r - i * 0.75,
        f.a,
        f.arc * (1 - i * 0.06),
        k > 0.7 ? 1 : 2,
      )
    }
  }
  if (f.type === 'pulse' || f.type === 'bass') {
    const tones = f.type === 'pulse' ? [mint, milk, '#1fa5a5'] : [red, milk, pink]
    tones.forEach((tone, i) =>
      ring(tone, f.x, f.z, f.r * Math.max(0.1, k - i * 0.13), {
        thick: k > 0.75 ? 1 : 2,
        dash: k > 0.6 ? 6 : 0,
      }),
    )
  }
  if (f.type === 'trail' && !rig.actor) {
    const [u, v] = at(f.x, 0.25 + k * 0.4, f.z),
      r = Math.round(5 * (1 - k))
    px(milk, u - r, v - r + 1, r * 2, r * 2 - 2)
    px(milk, u - r + 1, v - r, r * 2 - 2, r * 2)
  }
  if (f.type === 'pop') boom(f, k)
  if (f.type === 'hit') {
    const [u, v] = at(f.x, 1.7, f.z),
      r = (3 + k * 8) * e,
      s = k < 0.5 ? 2 * e : e
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + f.x
      px(i % 2 ? gold : milk, u + Math.cos(a) * r, v + Math.sin(a) * r, s, s)
    }
  }
  if (f.type === 'spark') {
    const [a, b] = at(f.x, 1.3, f.z),
      [u, v] = at(f.tx, 1.3, f.tz),
      n = Math.max(4, Math.hypot(u - a, v - b) / 2 / e)
    for (let i = 0; i <= n; i++) {
      const j = Math.round(Math.sin(i * 1.9 + Math.floor(t * 30)) * 3) * e
      px(mint, a + ((u - a) * i) / n - 1, b + ((v - b) * i) / n + j - 1, 2 * e + 1, 2 * e + 1)
      px(milk, a + ((u - a) * i) / n, b + ((v - b) * i) / n + j, 2 * e - 1, 2 * e - 1)
    }
  }
}
const ammo = { tu: 'cube', david: 'bolt', fede: 'ball', migue: 'brick', javier: 'pizza', pepe: 'orange' }
function shot(b, t) {
  const y = b.id === 'migue' ? 0 : (b.height ?? 1.05)
  if (b.id === 'nico') {
    const [u, v] = at(b.x, y, b.z),
      [i, j] = screenVector(Math.cos(b.a), Math.sin(b.a))
    const n = Math.hypot(i, j * sin)
    const length = Math.round(9 * Math.max(0.68, scale))
    for (let k = -length; k <= length; k++) px(night, u + (i * k) / n - 1, v + (j * sin * k) / n - 1, 3, 3)
    for (let k = -length; k <= length; k++) {
      const tip = k > length - 3 ? 2 : 1
      px(k > length - 4 ? milk : '#c6d3e3', u + (i * k) / n, v + (j * sin * k) / n, tip, tip)
    }
    return
  }
  let name = ammo[b.id]
  const turn = (t * 12) & 1
  if (turn && name === 'ball') name = 'ball2'
  if (turn && name === 'pizza') name = 'pizza2'
  put(name, b.x, y, b.z, name === 'bolt' && !right(b.a ?? 0))
}
function beams(t) {
  for (const [i, tone] of [
    [1, 0.2, 0.75],
    [0.2, 0.85, 1],
    [1, 0.65, 0.2],
  ].entries()) {
    const x = stage.x - 3 + Math.sin(t * 1.3 + i * 2) * 2,
      z = stage.z + (i - 1) * 4 + Math.sin(t * 1.9 + i) * 1.5
    rig.light(x, 1.5, z, 6, tone, 0.85)
    rig.spotlight?.([stage.x - 1.8, 6.56, stage.z + (i - 1) * 3.4], [x - 1.5, 0, z], tone)
  }
}
function band(t, frontman) {
  actor('drummer', drumSeat.x, drumSeat.z, { y: drumSeat.y, frame: walk(t, 9), shade: 0 })
  actor('bassist', stage.x - 0.55, stage.z - 2.85, { y: 1.05, frame: walk(t, 5), shade: 0 })
  actor('guitarist', stage.x - 0.6, stage.z + 2.9, { y: 1.05, right: false, frame: walk(t, 6), shade: 0 })
  if (!frontman) return
  const { x, y, z, f = 0 } = frontman
  actor('robe', x, z, {
    y,
    right: false,
    frame: walk(t, 7),
    shade: 0,
    hop: Math.max(0, Math.sin(t * 12)) * 3 * scale * (1 - f),
    big: 1.15 + (sizeOf('robe') - 1.15) * f,
  })
}
function street(g, cast, later, seen) {
  const t = g.t
  if (distance(g.hero, rescue) < 40) {
    const free = g.phase === 'rescue'
    disc(free ? mint : gold, rescue.x, rescue.z, 1.98, true)
    ring(free ? mint : gold, rescue.x, rescue.z, 1.98, { dash: 2, turn: t * 0.6 })
    cast.push([
      depth(rescue),
      () =>
        actor(g.friend, rescue.x, rescue.z, {
          pose: free ? '' : 'panic',
          right: false,
          frame: walk(t, 6),
          shade: 0,
          hop: free ? Math.max(0, Math.sin(t * 8)) * 6 * scale : 0,
        }),
    ])
    later.push(() => {
      const label = g.friend === 'fede' ? 'Fede' : 'Tu colega'
      const name = free ? sign : text
      name(label, ...lift(at(rescue.x, 0, rescue.z), Math.round(40 * scale) + 7))
    })
  }
  if (g.phase === 'street' && seen(corb)) {
    disc(gold, corb.x, corb.z, 2.7, true)
    ring(gold, corb.x, corb.z, 2.7, { dash: 2, turn: t * 0.5 })
    later.push(() => sign('El Corb', ...lift(at(corb.x, 0, corb.z), 6)))
  }
  for (const a of g.speakers) {
    if (!seen(a)) continue
    cast.push([
      depth(a),
      () => speaker(a.x, a.z, { broken: a.hp <= 0, white: a.flash > t, t, live: g.phase === 'concert' }),
    ])
  }
  if (g.leap) {
    const { x, z, r } = landingZone
    const fill = (t - g.leap.cue) / (g.leap.end - g.leap.cue)
    disc(red, x, z, r, true)
    disc(red, x, z, r * fill)
    ring(red, x, z, r, { thick: 2 })
  }
  if (g.singer?.hp > 0 && seen(g.singer) && !world.behindRoof(g.singer)) {
    const { x, z } = g.singer
    ring(pink, x, z, 0.95, { dash: 1.27, turn: -t })
    later.push(() => text('Robe', ...lift(at(x, 0, z), Math.round(40 * scale * sizeOf('robe')) + 13), gold))
  }
  for (const d of g.warnings) {
    disc(red, d.x, d.z, d.r, true)
    disc(red, d.x, d.z, d.r * (1 - (d.end - t) / 1.35))
    ring(red, d.x, d.z, d.r, { thick: 2 })
  }
}

// The terrace. People are painted as they come, already sorted from back to front.
let opened
export function drawPerson(w, scene, a) {
  if (opened !== scene.time) {
    open(w)
    rig.light(campanar.x, 3, campanar.z, 15, warm, 0.5)
    opened = scene.time
  }
  const time = scene.time + a.seed
  const standing = a.player && scene.index >= 10
  const behind = a.front && a.sitting && !a.active
  const drink = a.sitting && scene.index < 2 && (a.kind === 'fede' || a.seed % 3 < 1.6)
  let pose = ''
  if (behind) pose = 'back'
  else if (drink && (a.active || Math.sin(time * 1.4) > 0.55)) pose = 'toast'
  else if (a.sitting) pose = 'sit'
  else if (a.running && !a.zombie && !a.child && a.seed % 2 < 1.2) pose = 'panic'
  if (a.active || standing) {
    disc(gold, a.x, a.z, 0.74, true)
    ring(gold, a.x, a.z, 0.77, { dash: 1.27, turn: time })
  }
  const hop = a.active ? Math.max(0, Math.sin(time * 9)) * 4 * scale : 0
  const shiver = a.bitten && (time * 20) & 1 ? 0.07 : 0
  const [u, v] = actor(a.kind, a.x + shiver, a.z, {
    right: a.side > 0,
    frame: a.running || a.bite ? walk(time, 9) : a.sitting ? Number(Math.sin(time * 3.2) > 0.6) : 0,
    shade: 0,
    pose,
    hop,
    alpha: a.alpha,
  })
  if (a.bitten) scene.bite = [u, v - 40 * scale - 8]
  const [x, feet] = w.place(a.x, 0, a.z)
  return { x, y: feet - 40 * scale * rig.block, feet }
}
export function drawExtras(w, scene) {
  if (opened !== scene.time) open(w)
  opened = null
  const t = scene.time,
    p = Math.max(0, scene.since(2))
  if (p < 2.6) {
    const { x, z } = onPlaza(
      1.95 * Math.sin(1.7 * (t - p)) + p * 6.2,
      5.48 + 0.38 * Math.cos(2 * t) + p * 1.8,
    )
    const [u, v] = at(x, 0, z)
    c.globalAlpha = 0.5
    px(night, u - 3 * e, v - e, 7 * e, 2 * e)
    c.globalAlpha = 1
    put((t * 8) & 1 ? 'ball' : 'ball2', x, 0.4 + 0.9 * Math.abs(Math.sin(t * 4.5)), z)
  }
  if (p < 3.65)
    for (let i = 0; i < 13; i++) {
      const dt = Math.max(0, p - i * 0.046),
        side = i % 2 ? -1 : 1
      const { x, z } = onPlaza(
        side * ((i % 6) * 0.85 + 0.37 + dt * (1.9 + (i % 3) * 1.3)),
        6.9 + Math.sin(i * 1.88) * 0.82 - dt * 3.1,
      )
      put(
        dt ? ((t * 14 + i) & 1 ? 'fly' : 'fly2') : 'pigeon',
        x,
        0.25 + dt * (4.4 + (i % 4) * 0.56) + dt * dt * 1.4 + (!dt && Math.sin(t * 4 + i) > 0.8 ? 0.1 : 0),
        z,
        side < 0,
      )
    }
  rig.render(t)
  rig.night?.(t, api)
  if (scene.bite) text('¡ÑAM!', ...scene.bite, gold)
  scene.bite = null
}
// The tail of the balloon: a triangle in blocks, from its edge to the speaker's head.
export function tail(w, from, head) {
  const [x, y] = rig.dot(from),
    [u, v] = rig.dot(head)
  const s = Math.sign(v - y) || 1,
    corners = [
      [x - 6 * e, y - s * 3 * e],
      [x + 6 * e, y - s * 3 * e],
      [u, v],
    ]
  const inside = (a, b) => {
    let sign = 0
    for (let i = 0; i < 3; i++) {
      const [p, q] = corners[i],
        [m, n] = corners[(i + 1) % 3]
      const k = Math.sign((m - p) * (b - q) - (n - q) * (a - p))
      if (k && sign && k !== sign) return false
      sign ||= k
    }
    return true
  }
  const cells = []
  for (let b = Math.min(y - 3 * e, v); b <= Math.max(y + 3 * e, v); b++)
    for (let a = Math.min(x - 6 * e, u); a <= Math.max(x + 6 * e, u); a++)
      if (inside(a, b)) cells.push([a, b])
  for (const [tone, r] of [
    [night, 2 * e],
    [milk, e],
    ['#1f1c3f', 0],
  ])
    for (const [a, b] of cells) px(tone, a - r, b - r, 1 + 2 * r, 1 + 2 * r)
}

// Title screen: the town under the moon and the dead of the festival coming up the street.
const town = { x: -932, z: -222, a: 1.25, u: 70, v: 70, open: 14 }
const stop = { id: 'title', x: town.x, z: town.z, y: 14, tilt: 0.19, front: 0, box: town }
export function drawMenu(w, t, hero) {
  const wide = w.w / w.h > 1
  stop.block = (a, b) => Math.max(2, Math.round(Math.min(a / 330, b / (wide ? 190 : 330))))
  stop.width = wide ? 74 : 40
  stop.portrait = stop.width
  stop.height = wide ? 42 : 86
  stop.y = wide ? 13 : 1
  stop.a = town.a + Math.sin(t * 0.12) * 0.035
  // The dome and the bell tower of the church stand against the moon.
  const spot = wide ? stop : { ...stop, x: -938, z: -245 }
  w.draw(spot, spot)
  open(w)
  rig.begin(town.x, town.z, 60)
  rig.pass.uniforms.moon.value.set(wide ? 0.8 : 0.6, wide ? 0.8 : 0.83)
  rig.render(t)
  c = low
  const { cols, rows } = rig
  const base = wide ? rows : Math.round(rows * 0.46)
  // Far crowd: silhouettes against the lit street
  for (const [row, tone, y, step] of [
    [0, '#321643', 21, 15],
    [1, '#1f1c3f', 9, 19],
  ]) {
    px(tone, 0, base - y - 4, cols, 30)
    for (let i = -1; i < cols / step + 1; i++) {
      const kind = ['fiber', 'roto', 'corb', 'tren', 'robe'][(i * 7 + row * 3 + 14) % 5]
      const s = pixelSprite(kind, walk(t * 0.5 + i * 0.7, 4), 2)
      const x = i * step + ((i * 13) % 7),
        flip = x > cols * 0.62
      const high = base - y + ((i * 5) % 4) - 40
      silhouette(s, x, high, tone, flip)
      // Eyes in the dark
      if ((t * 1.3 + i * 0.37 + row) % 3 < 0.12) continue
      for (const e of [16, 21])
        px(row ? '#ff3b4e' : '#c14e3b', x + (flip ? -1 : 1) * (e - W / 2) - (flip ? 2 : 0), high + 18, 2, 2)
    }
  }
  // The heroes, on the right, at double size
  const u = Math.round(cols * (wide ? 0.72 : 0.5)),
    v = base - 4
  const pal = hero === 'fede' ? 'tu' : 'fede'
  px('#15132b', 0, base - 9, cols, rows - base + 9)
  for (let x = 0; x < cols; x += 2) px('#15132b', x, base - 10)
  c = w.ctx
  rig.night?.(t, api)
  stand(pal, u - 38, v, walk(t * 0.4, 2) & 1, true)
  stand(hero, u + 2, v + 2, walk(t * 0.4 + 1, 2) & 1, true)
  const y = Math.abs(Math.sin(t * 4)) * 22
  const ball = item((t * 6) & 1 ? 'ball' : 'ball2')
  c.drawImage(ball, u - 66, Math.round(v - 14 - y), 14, 14)
  if (wide) {
    stand('corb', u + 46, v + 3, walk(t, 4), false, 1)
    stand('fiber', u + 74, v + 8, walk(t + 0.4, 4), false, 1)
  }
}
const masks = new Map()
function silhouette(s, x, y, tone, flip) {
  const key = tone
  if (!masks.has(s)) masks.set(s, {})
  const set = masks.get(s)
  if (!set[key]) {
    const k = document.createElement('canvas')
    k.width = s.width
    k.height = s.height
    const g = k.getContext('2d')
    g.drawImage(s, 0, 0)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = tone
    g.fillRect(0, 0, k.width, k.height)
    set[key] = k
  }
  c.save()
  c.translate(x, y)
  if (flip) c.scale(-1, 1)
  c.drawImage(set[key], -W / 2, 0)
  c.restore()
}
function stand(kind, x, y, frame, facing, shade = 0) {
  if (rig.actor)
    return rig.actor(twice(pixelSprite(kind, frame, 0)), Math.round(x), Math.round(y), {
      ...{ x: 0, z: 0, right: facing, mode: 1, eyes: undead(kind) },
    })
  c.save()
  c.translate(Math.round(x), Math.round(y))
  if (!facing) c.scale(-1, 1)
  c.drawImage(twice(pixelSprite(kind, frame, shade)), -footX * 2, -footY * 2)
  c.restore()
}

export function drawConcert(w, stopAt, t, hero) {
  w.draw(stopAt, stopAt)
  open(w)
  rig.begin(stage.x, stage.z, 40)
  beams(t)
  rig.light(stage.x - 2, 3, stage.z, 8, [1, 0.5, 0.7], 1.2)
  rig.render(t)
  band(t, mic)
  for (const a of amps) speaker(a.x, a.z, { t, live: true })
  if (!hero) return
  const friend = hero === 'fede' ? 'tu' : 'fede'
  actor(hero, stage.x - 5.2, stage.z - 1.9, { right: true, shade: 0 })
  actor(friend, stage.x - 5, stage.z + 1.9, { right: false, shade: 0, pose: 'panic', frame: walk(t, 5) })
}

// Portraits for the selector: the same heads, close up.
export function booth() {
  const n = 22,
    faces = document.createElement('canvas')
  faces.width = faces.height = n * 3
  const g = faces.getContext('2d')
  const backs = [
    '#6b2439',
    '#1d2f63',
    '#146a82',
    '#4a1d56',
    '#0e3a55',
    '#96343b',
    '#26694a',
    '#4b3a78',
    '#84564b',
  ]
  ids.forEach((kind, i) => {
    const x = (i % 3) * n,
      y = Math.floor(i / 3) * n
    g.save()
    g.beginPath()
    g.rect(x, y, n, n)
    g.clip()
    g.fillStyle = backs[i]
    g.fillRect(x, y, n, n)
    g.drawImage(pixelSprite(kind), x - 6, y - 6)
    g.restore()
  })
  const big = document.createElement('canvas')
  big.width = big.height = n * 24
  const b = big.getContext('2d')
  b.imageSmoothingEnabled = false
  b.drawImage(faces, 0, 0, big.width, big.height)
  const sprites = {}
  for (const kind of ['fiber', 'roto', 'corb', 'tren', 'boss', 'robe', 'hero']) {
    const k = (sprites[kind] = document.createElement('canvas'))
    k.width = 288
    k.height = 264
    const s = k.getContext('2d')
    s.imageSmoothingEnabled = false
    s.drawImage(pixelSprite(kind), (288 - W * 6) / 2, 264 - H * 6 + 8, W * 6, H * 6)
  }
  return { faces: big.toDataURL('image/png'), sprites }
}
