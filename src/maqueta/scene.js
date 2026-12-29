import * as T from 'three'
import { corb, rescue, stage, onPlaza, campanar, terraceAngle } from '../locations.js'
import { enemies, distance } from '../game.js'
import { cast } from './figures.js'
import { Rig } from './rig.js'
import { Shelf } from './props.js'
import { look } from '../look.js'
import { toy, ground } from './materials.js'

let coral = '#ff5a5a',
  gold = '#ffc928',
  teal = '#1fb8ac'
// Each look can bring its own colours for danger, targets and help.
function inks() {
  ;[coral, gold, teal] = look.signals ?? ['#ff5a5a', '#ffc928', '#1fb8ac']
}
const confetti = ['#ff6f61', '#ffd04a', '#35b6c0', '#ffffff', '#a894ff']

function words(c, text, x, y, size, color = '#ffffff', edge = look.type.edge) {
  c.font = size + 'px ' + ((/^[-+]?\d/.test(text) && look.type.digits) || look.type.title)
  c.textAlign = 'center'
  c.lineJoin = 'round'
  c.lineWidth = size * 0.26
  c.strokeStyle = edge
  c.strokeText(text, x, y)
  c.fillStyle = color
  c.fillText(text, x, y)
}
function pill(c, text, x, y, size, back = look.type.paper, ink = look.type.ink) {
  c.font = '700 ' + size + 'px ' + look.type.text
  c.textAlign = 'center'
  const w = c.measureText(text).width + size * 1.3,
    h = size * 1.62
  c.fillStyle = '#1b3a5e33'
  c.beginPath()
  c.roundRect(x - w / 2, y - h / 2 + size * 0.2, w, h, h / 2)
  c.fill()
  c.fillStyle = back
  c.beginPath()
  c.roundRect(x - w / 2, y - h / 2, w, h, h / 2)
  c.fill()
  c.fillStyle = ink
  c.fillText(text, x, y + size * 0.35)
}

// Dashes laid every metre, measured from the destination so that they stand still while you walk.
function trail(shelf, route, t) {
  const gap = 1.25
  let far = 0,
    count = 0
  for (let i = 1; i < route.length && count < 90; i++) {
    const a = route[i - 1],
      b = route[i],
      d = distance(a, b)
    const turn = -Math.atan2(b.z - a.z, b.x - a.x)
    for (let k = gap - (far % gap) - ((-t * 1.6) % gap) - gap; k < d; k += gap) {
      if (k < 0 || far + k < 1.4) continue
      shelf.prop('dash', a.x + ((b.x - a.x) * k) / d, 0.05, a.z + ((b.z - a.z) * k) / d, { turn, tint: gold })
      if (++count > 90) break
    }
    far += d
  }
}
function waves(shelf, f, k, tint) {
  const r = f.reach * (0.25 + 0.75 * k)
  shelf.arc(f.x, f.z, r, f.a, f.arc, tint, 0.2 * (1 - k) * (look.fan ?? 1), 0.5, true)
  for (let i = 0; i < 3; i++)
    shelf.arc(f.x, f.z, r * (1 - i * 0.2), f.a, f.arc, i === 1 ? '#ffffff' : tint, 0.95 * (1 - k * k), 1.1)
}
function burst(shelf, f, t) {
  const dt = t - f.at,
    n = f.big ? 16 : 9
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + f.x,
      v = 2.4 + ((i * 7) % 5) * 0.75
    const y = 1.3 + dt * (6.5 + (i % 3) * 1.6) - 14 * dt * dt
    if (y < 0.03) continue
    shelf.prop('bit', f.x + Math.cos(a) * v * dt, y, f.z + Math.sin(a) * v * dt, {
      turn: a + dt * 9,
      tilt: dt * 13 + i,
      size: 1.25,
      tint: confetti[i % 5],
    })
  }
  const k = dt / f.life
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + f.z
    shelf.prop(
      'puff',
      f.x + Math.cos(a) * k * 1.1,
      0.7 + (i % 2) * 0.7 + k * 0.5,
      f.z + Math.sin(a) * k * 1.1,
      {
        size: (f.big ? 1.6 : 1.05) * Math.sin(Math.PI * Math.min(1, k * 0.85 + 0.15)),
      },
    )
  }
}
const shotProp = {
  tu: 'pixel',
  david: 'bolt',
  fede: 'ball',
  migue: 'brick',
  javier: 'pizza',
  pepe: 'orange',
  nico: 'harpoon',
}

export function drawGame(world, g) {
  inks()
  const { rig, ctx: c, w, h, scale: s } = world
  const { shelf } = rig
  const p = g.hero,
    t = g.t
  world.draw(p)
  c.clearRect(0, 0, w, h)
  rig.begin()
  const near = (a, pad = 5) => {
    const [x, y] = world.project(a)
    return x > -pad * s && x < w + pad * s && y > -pad * s && y < h + pad * s
  }
  if (g.route.length) trail(shelf, g.route, t)
  const labels = []
  for (const a of g.sites) {
    if (a.used || !near(a)) continue
    shelf.ring(a.x, a.z, a.radius ?? 2.15, gold, 0.95)
    shelf.disc(a.x, a.z, a.radius ?? 2.15, gold, 0.28)
    shelf.prop('star', a.x, 1.5 + Math.sin(t * 3) * 0.18, a.z, {
      turn: rig.angle + Math.sin(t * 2) * 0.6,
      size: 1.35,
    })
    labels.push([a.name, a, 3.35])
  }
  for (const d of g.drops) {
    if (!near(d, 1)) continue
    const hop = Math.max(0, 1 - (t - d.at) * 2.4)
    shelf.prop('band', d.x, 0.42 + Math.abs(Math.sin(hop * 5)) * hop + Math.sin(t * 4 + d.x) * 0.08, d.z, {
      turn: t * 2.2 + d.x,
      tilt: 0.5,
      size: 1.15,
    })
  }
  for (const a of g.mobs) {
    if (!near(a, 3)) continue
    const roof = world.behindRoof(a),
      d = distance(a, p)
    if (roof && d > 5) continue
    const size = enemies[a.kind].size
    rig.person(a.kind, a.x, a.z, a.dir, size, {
      id: a,
      t: t + a.offset,
      walk: a.warning ? 0 : 1,
      glow: a.flash > t ? 2.6 : 1,
      behind: '#8a5a78',
      roll: a.warning ? Math.sin(t * 40) * 0.05 : 0,
    })
    if (a.warning) {
      const fill = 1 - (a.warning.end - t) / 0.78
      if (a.kind === 'roto') {
        shelf.disc(a.x, a.z, 3.8 * fill, coral, 0.4)
        shelf.ring(a.x, a.z, 3.8, coral, 0.95)
      } else {
        shelf.arc(a.x, a.z, 9, a.warning.aim, 0.13, coral, 0.35, 0.07, true)
        shelf.arc(a.x, a.z, 9 * fill, a.warning.aim, 0.13, coral, 0.5, 0.09, true)
      }
    }
  }
  if (g.phase) street(world, g, labels, near)

  shelf.ring(p.x, p.z, 0.98, '#ffffff', 0.95)
  shelf.disc(p.x, p.z, 0.98, gold, 0.5)
  const kind = p.look ?? 'hero'
  const blink = t < g.hurtEnd && Math.sin(t * 38) > 0
  rig.person(kind, p.x, p.z, p.dir, 1.16, {
    id: 'hero',
    t,
    walk: p.moving ? 1 : 0,
    aim: g.nextHit - t > 0.3,
    glow: blink ? 1.9 : 1,
    tint: blink ? '#ff9d92' : undefined,
    behind: '#2f8fe0',
  })
  shelf.prop('pin', p.x, 3.75 + Math.sin(t * 5) * 0.12, p.z)

  for (const f of g.fx) {
    const k = (t - f.at) / f.life
    if (f.type === 'cone') waves(shelf, f, k, gold)
    if (f.type === 'pulse' || f.type === 'bass') {
      const tint = f.type === 'pulse' ? teal : coral
      shelf.disc(f.x, f.z, f.r * k, tint, 0.35 * (1 - k))
      for (let i = 0; i < 3; i++)
        shelf.ring(
          f.x,
          f.z,
          f.r * k * (1 - i * 0.17),
          i === 1 ? '#ffffff' : tint,
          0.95 * (1 - k * k),
          0.4 + i * 0.1,
        )
    }
    if (f.type === 'trail') shelf.prop('puff', f.x, 0.3 + k * 0.4, f.z, { size: 0.85 * (1 - k) })
    if (f.type === 'pop') burst(shelf, f, t)
    if (f.type === 'hit')
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + f.x
        shelf.prop('puff', f.x + Math.cos(a) * k * 0.9, 1.7 + Math.sin(a) * k * 0.6, f.z + 0.3, {
          size: 0.42 * (1 - k),
          tint: i % 2 ? gold : 'white',
        })
      }
    if (f.type === 'spark') {
      const dx = f.tx - f.x,
        dz = f.tz - f.z,
        n = Math.max(3, Math.round(Math.hypot(dx, dz) * 2))
      for (let i = 0; i <= n; i++)
        shelf.prop(
          'puff',
          f.x + (dx * i) / n + Math.sin(i * 9 + t * 60) * 0.16,
          1.3 + Math.cos(i * 7) * 0.2,
          f.z + (dz * i) / n,
          { size: 0.34, tint: i % 2 ? '#ffe14a' : '#ffffff', glow: 1.6 },
        )
    }
  }
  for (const b of g.shots ?? []) {
    const flat = b.id === 'migue'
    shelf.prop(shotProp[b.id], b.x, flat ? 0.02 : (b.height ?? 1.05), b.z, {
      turn: ['javier', 'fede', 'migue'].includes(b.id) ? (flat ? b.at : t * 11) : -(b.a ?? 0),
      tilt: b.id === 'fede' ? t * 9 : 0,
      size: b.id === 'fede' ? 1.15 : 1,
    })
  }
  for (const b of g.missiles) shelf.prop('mug', b.x, 1.2, b.z, { turn: t * 8, tilt: t * 7, size: 1.2 })
  for (const d of g.discs) shelf.prop('vinyl', d.x, 1.05, d.z, { turn: -t * 12 })
  rig.render()

  for (const [text, a, y] of labels) {
    const [x, v] = world.place(a.x, y, a.z)
    pill(c, text, x, v, Math.max(14, s * 0.62))
  }
  for (const a of [...g.mobs, ...(g.phase === 'concert' ? g.speakers : [])]) {
    if (!(a.hp > 0 && a.hp < a.max) || !near(a, 2) || world.behindRoof(a)) continue
    const size = enemies[a.kind]?.size ?? 1.5
    const [x, y] = world.place(a.x, 2.65 * size, a.z),
      r = size * s * 0.62
    c.lineCap = 'round'
    for (const [color, width, to] of [
      ['#ffffff', 9, 1],
      [coral, 5, a.hp / a.max],
    ]) {
      c.beginPath()
      c.moveTo(x - r, y - 8)
      c.lineTo(x - r + 2 * r * to, y - 8)
      c.lineWidth = width
      c.strokeStyle = color
      c.stroke()
    }
  }
  for (const f of g.fx) {
    if (!f.text) continue
    const k = (t - f.at) / f.life,
      [x, y] = world.place(f.x, 3 + 1.6 * k, f.z)
    c.globalAlpha = Math.min(1, (1 - k) * 2.5)
    words(
      c,
      f.text,
      x,
      y,
      Math.max(20, s * 0.86),
      f.type === 'damage' ? '#ffffff' : '#ffffff',
      f.type === 'damage' ? '#d93a3a' : '#128d83',
    )
    c.globalAlpha = 1
  }
  if (t < g.flashEnd) {
    const grad = c.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, Math.max(w, h) * 0.62)
    grad.addColorStop(0, '#ff5a5a00')
    grad.addColorStop(1, '#ff5a5aa0')
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
  }
}

function street(world, g, labels, near) {
  const { rig } = world,
    { shelf } = rig
  const t = g.t
  if (distance(g.hero, rescue) < 40) {
    const free = g.phase === 'rescue'
    shelf.disc(rescue.x, rescue.z, 1.98, free ? teal : gold, 0.35)
    shelf.ring(rescue.x, rescue.z, 1.98, free ? teal : gold, 0.95)
    rig.person(g.friend, rescue.x, rescue.z, Math.PI, 1.12, { t, cheers: 1, panic: !free, behind: '#2f8fe0' })
    labels.push([g.friend === 'fede' ? 'Fede' : 'Tu colega', rescue, 3.6])
  }
  if (g.phase === 'street' && near(corb)) {
    shelf.disc(corb.x, corb.z, 2.7, gold, 0.3)
    shelf.ring(corb.x, corb.z, 2.7, gold, 0.95)
    labels.push(['El Corb', corb, 1.6])
  }
  for (const a of g.speakers) {
    if (!near(a)) continue
    const beat = g.phase === 'concert' ? 1 + 0.025 * Math.sin(t * 20) : 1
    shelf.prop(a.hp > 0 ? 'amp' : 'wreck', a.x, 0, a.z, {
      turn: -Math.PI / 2,
      size: beat,
      glow: a.flash > t ? 2.4 : 1,
    })
  }
  if (g.phase === 'concert') singer(rig, t)
  for (const d of g.warnings) {
    shelf.disc(d.x, d.z, d.r, coral, 0.22)
    shelf.disc(d.x, d.z, d.r * (1 - (d.end - t) / 1.35), coral, 0.42)
    shelf.ring(d.x, d.z, d.r, coral, 1)
  }
}
export function singer(rig, t) {
  rig.person('robe', stage.x - 0.9, stage.z + Math.sin(t * 0.9) * 0.5, Math.PI, 1.25, {
    t,
    lift: 1.05,
    lean: 0.1,
    roll: Math.sin(t * 6) * 0.07,
    nod: 0.18 * Math.sin(t * 12),
  })
}

// The terrace. Real chairs, real table: the guests only have to sit down.
const steps = new Map()
export function drawPerson(world, scene, a) {
  inks()
  const { rig } = world
  const key = a.id ?? a.kind + a.seed
  const time = scene.time + a.seed
  const last = steps.get(key)
  const move = last && Math.hypot(a.x - last.x, a.z - last.z) > 0.004
  // Local axes of the square: +v looks towards the camera.
  const v = Math.atan2(Math.cos(terraceAngle), Math.sin(terraceAngle)),
    u = Math.atan2(-Math.sin(terraceAngle), Math.cos(terraceAngle))
  let dir = a.front ? v + Math.PI : v
  if (!a.sitting) dir = a.side > 0 ? u : u + Math.PI
  if (a.sitting) dir += (a.front ? 1 : -1) * a.side * 0.35
  if (move && !a.sitting) dir = Math.atan2(a.z - last.z, a.x - last.x)
  if (a.player && scene.index >= 10) dir = v - 0.3
  steps.set(key, { x: a.x, z: a.z })
  const size = a.child
    ? 0.66
    : a.zombie
      ? 1.02
      : a.player && scene.index >= 10
        ? 1.16
        : a.active
          ? 1.06
          : 0.92
  const jump = a.active ? Math.max(0, Math.sin(time * 6)) * 0.1 : 0
  rig.person(a.kind, a.x, a.z, dir, size, {
    id: key,
    t: time,
    walk: a.running ? 1 : 0,
    sit: a.sitting,
    lift: (a.sitting ? 0.02 : 0) + jump,
    lean: a.front && a.sitting ? 0.06 : a.sitting ? 0.24 : 0.36,
    panic: a.running && !a.zombie && !a.child && a.seed % 2 < 1.2,
    cheers: a.active ? 0.6 + 0.4 * Math.sin(time * 6) : 0.25 + 0.25 * Math.sin(time * 2.7),
    bottle: a.sitting && scene.index < 2 && a.seed % 3 < 1.8,
    nod: a.active ? 0.1 * Math.sin(time * 11) : 0,
    roll: a.bitten ? 0.2 * Math.sin(time * 14) : 0,
    glow: 1,
  })
  if (a.active || (a.player && scene.index >= 10)) {
    rig.shelf.disc(a.x, a.z, 0.95, gold, 0.55)
    rig.shelf.ring(a.x, a.z, 1, '#ffffff', 1)
  }
  const [x, y] = world.place(a.x, 2.55 * size, a.z),
    [, feet] = world.place(a.x, 0, a.z)
  if (a.bitten) scene.bite = [x, y - 16]
  return { x, y, feet }
}
export function drawExtras(world, scene) {
  const { rig, ctx: c, scale: s } = world,
    { shelf } = rig
  const t = scene.time,
    p = Math.max(0, scene.since(2))
  if (p < 2.6) {
    const { x, z } = onPlaza(
      1.95 * Math.sin(1.7 * (t - p)) + p * 6.2,
      5.48 + 0.38 * Math.cos(2 * t) + p * 1.8,
    )
    shelf.prop('ball', x, 0.36 + 0.7 * Math.abs(Math.sin(t * 4.5)), z, { turn: t * 3, tilt: t * 5 })
  }
  if (p < 3.65)
    for (let i = 0; i < 13; i++) {
      const dt = Math.max(0, p - i * 0.046),
        side = i % 2 ? -1 : 1
      const { x, z } = onPlaza(
        side * ((i % 6) * 0.85 + 0.37 + dt * (1.9 + (i % 3) * 1.3)),
        6.9 + Math.sin(i * 1.88) * 0.82 - dt * 3.1,
      )
      const y = dt * (4.4 + (i % 4) * 0.56) + dt * dt * 1.4,
        turn = i * 1.7
      shelf.prop('pigeon', x, y, z, { turn, tilt: dt ? 0 : Math.max(0, Math.sin(t * 4 + i)) * 0.4 })
      for (const s of [0, Math.PI])
        shelf.prop('wing', x, y + 0.2, z, {
          turn: turn + s,
          roll: dt ? Math.sin(t * 26 + i) * 0.9 : -0.9,
          size: dt ? 1.5 : 0.7,
        })
    }
  rig.render(0.7)
  if (scene.bite) words(c, '¡ñam!', ...scene.bite, s * 0.62, gold)
  scene.bite = null
}

// The menu: a piece of the town centre on a stand, seen from a low camera.
const block = { x: -927, z: -249, a: -0.24, u: 32, v: 21 }
const planes = [0, 1, 2, 3].map((i) => {
  const a = -block.a + (i * Math.PI) / 2,
    n = new T.Vector3(-Math.cos(a), 0, -Math.sin(a)),
    d = i % 2 ? block.v : block.u
  return new T.Plane().setFromNormalAndCoplanarPoint(
    n,
    new T.Vector3(block.x - n.x * d, 0, block.z - n.z * d),
  )
})
function enter(world) {
  const g = new T.Group()
  const mat = (color) => new T.MeshLambertMaterial({ color })
  for (const [color, pad, y, h] of [
    ['#c9966a', 0.02, -0.7, 1.36],
    ['#fffaf0', 1.6, -2.4, 2],
  ]) {
    const m = new T.Mesh(new T.BoxGeometry((block.u + pad) * 2, h, (block.v + pad) * 2), mat(color))
    m.position.set(block.x, y, block.z)
    m.rotation.y = block.a
    m.receiveShadow = m.castShadow = true
    g.add(m)
  }
  world.scene.add(g)
  ground.push(...planes)
  return () => {
    ground.length = 0
    world.scene.remove(g)
  }
}
const stop = { id: 'menu', x: block.x, z: block.z, y: 5, tilt: 0.55, front: 0, box: block, enter }
export function drawMenu(world, t, hero) {
  const { rig, w, h } = world
  const wide = w / h > 1
  stop.a = -0.5 + Math.sin(t * 0.14) * 0.2
  stop.width = wide ? 114 : 74
  stop.height = wide ? 60 : 118
  // Leave room for the title: on the left in landscape, below in portrait.
  const shift = wide ? -23 : 0,
    drop = wide ? 0 : 26
  const spot = {
    ...stop,
    portrait: stop.width,
    x: block.x + Math.cos(stop.a) * shift + Math.sin(stop.a) * drop,
    z: block.z - Math.sin(stop.a) * shift + Math.cos(stop.a) * drop,
  }
  world.draw(spot, spot)
  world.ctx.clearRect(0, 0, w, h)
  rig.begin()
  const at = (u, v) => ({ x: campanar.x - 9 + u, z: campanar.z - 9 + v })
  const lead = at(0, 6)
  rig.person(hero, lead.x, lead.z, 1.35 + Math.sin(t) * 0.1, 3.5, { t, aim: true })
  const pal = at(-7.5, 1.5)
  rig.person(hero === 'fede' ? 'tu' : 'fede', pal.x, pal.z, 1.7, 3.1, { t: t + 1, walk: 0 })
  rig.shelf.prop('ball', pal.x + 3, 1.1 + Math.abs(Math.sin(t * 4)) * 1.6, pal.z + 2.6, {
    tilt: t * 5,
    size: 2.6,
  })
  for (const [i, kind] of ['fiber', 'corb', 'roto', 'fiber', 'tren', 'fiber', 'roto'].entries()) {
    const a = -2.5 + i * 0.44,
      p = at(Math.cos(a) * (12 + (i % 2) * 3.4), 5 + Math.sin(a) * (9.6 + (i % 2) * 2.4))
    rig.person(kind, p.x, p.z, Math.atan2(lead.z - p.z, lead.x - p.x), 2.35, { t: t * 0.6 + i, walk: 0.7 })
  }
  rig.render(0.55)
}

export function drawConcert(world, stopAt, t, hero, speaker) {
  const { rig } = world
  world.draw(stopAt, stopAt)
  world.ctx.clearRect(0, 0, world.w, world.h)
  rig.begin()
  singer(rig, speaker === 'Robe zombi' ? t * 1.6 : t * 0.5)
  for (const side of [-1, 1])
    rig.shelf.prop('amp', stage.x - 3, 0, stage.z + side * 4.5, { turn: -Math.PI / 2 })
  const friend = hero === 'fede' ? 'tu' : 'fede'
  rig.person(hero, stage.x - 5.2, stage.z - 1.7, 0.35, 1.2, { t, lean: 0 })
  rig.person(friend, stage.x - 5, stage.z + 1.7, -0.3 + Math.PI * 0.92 * (speaker === 'fede' ? 1 : 0), 1.2, {
    t: t + 2,
    lean: 0,
    id: 'friend',
  })
  rig.render(0.5)
}

// Studio portraits for the crew selector and the bestiary.
export function booth() {
  const canvas = document.createElement('canvas')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(288, 288, false)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50)
  const key = new T.DirectionalLight('#fff0d2', 3.1)
  key.position.set(-3, 5, 6)
  scene.add(new T.HemisphereLight('#dbeaff', '#d8a78c', 2), key)
  const world = { stop: { a: 0 }, scene }
  const rig = Object.assign(Object.create(Rig.prototype), { world, facing: new Map(), watch() {} })
  rig.shelf = new Shelf(scene, toy)
  const shot = (kind, y, half, high = 288, turn = 1.25) => {
    Object.assign(camera, { left: -half, right: half, top: half, bottom: -half })
    camera.position.set(0, y + 0.9, 8)
    camera.lookAt(0, y, 0)
    camera.updateProjectionMatrix()
    rig.begin()
    rig.person(kind, 0, 0, turn, 1, { t: 0.4, lean: 0 })
    rig.shelf.end()
    renderer.render(scene, camera)
    const copy = document.createElement('canvas')
    copy.width = 288
    copy.height = high
    copy.getContext('2d').drawImage(canvas, 0, (high - 288) / 2)
    return copy
  }
  const faces = document.createElement('canvas')
  faces.width = faces.height = 864
  const c = faces.getContext('2d'),
    sprites = {}
  const backs = [
    '#ffcf5c',
    '#8fc7ee',
    '#ffb09b',
    '#a5dccf',
    '#ffe08a',
    '#c9d9f2',
    '#ff9d8a',
    '#ffd48f',
    '#b9dba0',
  ]
  cast.slice(0, 9).forEach((kind, i) => {
    const x = (i % 3) * 288,
      y = Math.floor(i / 3) * 288
    c.fillStyle = backs[i]
    c.fillRect(x, y, 288, 288)
    c.drawImage(shot(kind, 1.68, 0.86), x, y)
  })
  for (const kind of cast.slice(9)) sprites[kind] = shot(kind, 1.3, 1.55, 264)
  renderer.dispose()
  renderer.forceContextLoss()
  return { canvas: faces, faces: faces.toDataURL('image/png'), sprites }
}
