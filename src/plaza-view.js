import { sprite } from './actors.js'
import { onPlaza, cafeTables, seatGap } from './locations.js'
import { smooth } from './plaza.js'
import { sin } from './world.js'
import { look } from './look.js'

const ink = '#1c152d',
  cream = '#fff8e4',
  sun = '#ffda28'
const mix = (from, to, n) => from + (to - from) * n
function oval(c, x, y, rx, ry, col, edge = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fillStyle = col
  c.fill()
  if (edge) {
    c.lineWidth = edge
    c.strokeStyle = ink
    c.stroke()
  }
}
function poly(c, fill, points, w = 0) {
  c.beginPath()
  for (const p of points) c.lineTo(...p)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (w) {
    c.lineWidth = w
    c.strokeStyle = ink
    c.stroke()
  }
}

function flock(world, scene) {
  const { ctx: c, scale: s } = world
  const t = scene.time,
    panic = scene.since(2)
  if (panic > 3.65) return
  for (let i = 0; i < 13; i++) {
    const dt = Math.max(0, panic - i * 0.046)
    const flap = Math.sin(23 * t + i * 3)
    const sign = i % 2 ? -1 : 1
    const u = sign * ((i % 6) * 0.85 + 0.37 + dt * (1.9 + (i % 3) * 1.3)),
      v = 6.9 + Math.sin(i * 1.88) * 0.82 - dt * 3.1
    const [x, y] = world.project(onPlaza(u, v))
    const z = dt * (4.4 + (i % 4) * 0.56) + dt * dt * 1.4
    c.save()
    c.globalAlpha = Math.min(1, Math.max(0, 3 - dt))
    if (dt < 0.78) oval(c, x, y, s * 0.2, s * 0.08, '#351d334b')
    c.translate(x, y - s * (0.11 + z * 0.59))
    const f = s * (1 + dt * 0.26)
    c.scale((sign * f) / 32, f / 32)
    if (dt > 0) {
      poly(c, ink, [
        [-6, -2],
        [-16, 2],
        [-10, 7],
        [4, 2],
      ])
      for (const wing of [-1, 1]) {
        poly(c, wing > 0 ? '#423752' : ink, [
          [0, 0],
          [wing * 11, -7 + flap * 10],
          [wing * 21, -10 + flap * 15],
          [wing * 14, flap * 10],
          [-3, 4],
        ])
      }
    }
    oval(c, 0, 0, 7, 4.4, '#615978', 1.4)
    oval(c, 5, -4 + (dt ? 0 : Math.sin(t * 4 + i) * 2), 3.7, 4, '#264e63', 1.4)
    poly(c, '#ee782c', [
      [8, -5],
      [12, -3],
      [8, -2],
    ])
    c.restore()
  }
}
function football(world, scene) {
  const { ctx: c, scale: s } = world
  const t = scene.time,
    p = Math.max(0, scene.since(2))
  const [x, y] = world.project(
    onPlaza(1.95 * Math.sin(1.7 * (t - p)) + p * 6.2, 5.48 + 0.38 * Math.cos(2 * t) + p * 1.8),
  )
  c.save()
  oval(c, x, y, s * 0.24, s * 0.09, '#24133466')
  c.translate(x, y - s * (0.23 + 0.46 * Math.abs(Math.sin(t * 4.5))))
  c.rotate(t * 4)
  c.scale(s / 40, s / 40)
  oval(c, 0, 0, 10, 10, cream, 2)
  poly(c, ink, [
    [0, -5],
    [5, -2],
    [3, 4],
    [-3, 4],
    [-5, -2],
  ])
  for (let i = 0; i < 5; i++) {
    c.rotate((Math.PI * 2) / 5)
    oval(c, 9, 0, 2.4, 2.4, ink)
  }
  c.restore()
}

function toast(c, up) {
  c.save()
  c.translate(25, -50 - 16 * up)
  c.rotate(0.28 - 0.43 * up)
  poly(
    c,
    '#27734a',
    [
      [-6, 6],
      [-6, -10],
      [-3, -14],
      [-3, -21],
      [3, -21],
      [3, -14],
      [6, -10],
      [6, 6],
    ],
    2.3,
  )
  c.fillStyle = '#ffda4a'
  c.fillRect(-5, -10, 10, 8)
  c.fillStyle = '#f03636'
  c.fillRect(-3, -21, 6, 3)
  oval(c, 0, 1, 6.6, 5.8, '#ffb777', 2.4)
  c.restore()
}

function person(world, scene, a) {
  const { ctx: c, scale: s } = world
  const [x, y] = world.project(a)
  if (x < -s * 3 || x > world.w + s * 3 || y < 0 || y > world.h + s * 4) return
  const time = scene.time + a.seed
  const nod = a.sitting ? Math.sin(time * 3.2) * 0.034 : 0
  const gesture = a.active ? Math.max(0, Math.sin(time * 6)) * 0.095 : 0
  const seated = a.sitting ? 0.86 : 1
  const size = s * a.scale
  const unit = size / 41
  c.save()
  c.globalAlpha = a.alpha
  oval(c, x, y, size * 0.68, size * 0.24, '#2b153555')
  if (a.active || (a.player && scene.index >= 10)) {
    c.save()
    c.translate(x, y)
    c.scale(1, 0.54)
    oval(c, 0, 0, size * 0.93, size * 0.93, '#ffda285e', 5)
    c.strokeStyle = sun
    c.lineWidth = 2.7
    c.stroke()
    c.restore()
  }
  const bounce = nod + gesture + (a.bitten ? 0.09 * Math.sin(time * 21) : 0)
  c.translate(x, y - s * bounce)
  c.scale(a.side * unit, unit * seated)
  if (a.bite) c.rotate(-0.27 + 0.23 * Math.sin(time * 11))
  if (a.bitten) c.rotate(0.18 * Math.sin(time * 11))
  const cafe = !a.zombie && !(a.player && scene.index >= 10)
  const back = a.front && a.sitting && !a.active
  const frame = sprite(a.kind, time, !!(a.running || a.bite), back ? 'back' : cafe)
  c.drawImage(frame, -72, -129, 144, 132)
  if (a.sitting && !back && scene.index < 2 && (a.kind === 'fede' || a.seed % 3 < 1.6)) {
    toast(c, a.active ? 0.86 + 0.12 * Math.sin(time * 6) : 0.4 + 0.34 * Math.sin(time * 2.7))
  }
  if (a.active) {
    poly(
      c,
      sun,
      [
        [-23, -103],
        [-43, -113],
        [-38, -120],
      ],
      2.2,
    )
    poly(
      c,
      sun,
      [
        [-19, -107],
        [-30, -124],
        [-21, -126],
      ],
      2.2,
    )
  }
  if (a.bitten) {
    c.rotate(-0.16)
    c.font = '400 35px Bangers'
    c.textAlign = 'center'
    c.lineWidth = 8
    c.strokeStyle = ink
    c.fillStyle = '#ffdc34'
    c.strokeText('¡ÑAM!', 10, -117)
    c.fillText('¡ÑAM!', 10, -117)
  }
  c.restore()
  return { x, y: y - size * seated * 2.78, feet: y }
}

// The non-WebGL street plan uses the same seats and metre coordinates.
function flatTables(world) {
  const { ctx: c, scale: s } = world
  for (const [u, v, n] of cafeTables) {
    const [x, y] = world.project(onPlaza(u, v))
    c.save()
    c.translate(x, y - 0.5 * s)
    c.scale(s, s * sin)
    const width = n * seatGap
    c.fillStyle = '#eea352'
    c.fillRect(-width / 2, -0.81, width, 1.62)
    c.lineWidth = 0.07
    c.strokeStyle = ink
    c.strokeRect(-width / 2, -0.81, width, 1.62)
    c.fillStyle = '#fd5848'
    c.fillRect(-width / 2, -0.2, width, 0.4)
    for (let j = 0; j < n; j++) {
      const left = (j - (n - 1) / 2) * seatGap
      oval(c, left, 0, 0.25, 0.25, cream)
      oval(c, left - 0.49, 0, 0.12, 0.17, '#217453')
    }
    c.restore()
  }
}

export class PlazaView {
  constructor(world, scene, balloon) {
    this.world = world
    this.scene = scene
    this.balloon = balloon
  }
  measure() {
    const b = this.balloon
    this.bw = b.offsetWidth
    this.bh = b.offsetHeight
    this.target = null
  }
  frameCamera() {
    const { world, scene } = this
    const { w, h, baseScale } = world
    const tight = w / h < 1
    const zoom = Math.max(baseScale, Math.min(w / (tight ? 11.8 : 21.6), h / 13.7)) * (look.closeUp ?? 1)
    const pull = scene.pullback
    const scale = mix(zoom, baseScale, pull)
    const focus = scene.focus
    const u = focus.u * (tight ? 0.8 : 0.32) + (scene.index === 4 ? 1.3 : 0)
    const v = focus.v * (tight ? 0.52 : 0.32) - (h < 560 ? 1.64 : 0.36)
    if (this.target !== focus) {
      this.from = this.current ?? { u, v }
      this.target = focus
      this.start = scene.time
    }
    const pan = smooth((scene.time - this.start) / 0.58)
    this.current = { u: mix(this.from.u, u, pan), v: mix(this.from.v, v, pan) }
    world.draw(onPlaza(this.current.u * (1 - pull), this.current.v * (1 - pull)), null, scale)
  }
  speech(head) {
    const { world, scene, bh, bw, balloon } = this
    if (scene.ending || scene.waiting || !head) return
    const { w, h, ctx: c } = world
    // Keep the speaker's head clear. Shift the balloon away from the sign over the bar.
    const tip = Math.max(0, head.y - 6)
    const pad = w < 600 ? 12 : 22
    const shift = scene.focus.u < 0 ? -1 : 1
    const s = world.scale
    const row = world.project(onPlaza(0, 0))[1]
    // Give the guests in front a balloon below the table so the tail misses the other faces.
    const below = scene.focus.front && head.feet + bh + 1.5 * s < h - 86
    const desired = scene.last || below ? (w - bw) / 2 : head.x - bw * 0.5 + shift * (bw * 0.5 + 2.26 * s)
    const x = Math.round(Math.max(pad, Math.min(w - bw - pad, desired)))
    const top = Math.min(tip - 1.08 * s, row - s * (w < h ? 6.5 : 3.72))
    const y = Math.round(below ? head.feet + 1.48 * s : Math.max(h < 500 ? 60 : 82, top - bh))
    const start = Math.min(x + bw - 32, Math.max(x + 32, head.x + shift * (w < h ? 3.5 * s : 31)))
    balloon.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
    if (scene.last) return
    if (look.tail) {
      const base = Math.min(x + bw - 46, Math.max(x + bw * 0.51, head.x + 2 * s))
      if (below) look.tail(world, [base, y], [head.x + s * 0.65, head.y + s * 0.78])
      else look.tail(world, [start, y + bh], [head.x, tip])
      return
    }
    c.save()
    const { fill = cream, stroke = ink } = look.balloon ?? {}
    c.fillStyle = fill
    c.strokeStyle = stroke
    c.lineWidth = 4
    c.beginPath()
    if (below) {
      const base = Math.min(x + bw - 46, Math.max(x + bw * 0.51, head.x + 2 * s))
      c.moveTo(base - 16, y + 7)
      c.quadraticCurveTo(base - 15, y - 13, head.x + s * 0.65, head.y + s * 0.78)
      c.quadraticCurveTo(base + 16, y - 18, base + 16, y + 7)
    } else {
      c.moveTo(start - 15, y + bh - 7)
      c.quadraticCurveTo(start - 14, y + bh + 14, head.x, tip)
      c.quadraticCurveTo(start + 14, y + bh + 14, start + 15, y + bh - 7)
    }
    c.fill()
    if (stroke) c.stroke()
    c.restore()
  }
  draw() {
    const { world, scene } = this
    this.frameCamera()
    const { ctx: c, w, h } = world
    c.clearRect(0, 0, w, h)
    c.lineCap = c.lineJoin = 'round'
    if (!world.renderer) flatTables(world)
    world.rig?.begin()
    const drawActor = world.rig ? look.drawPerson : person
    const actors = scene.actors().sort((a, b) => world.project(a)[1] - world.project(b)[1])
    let head
    for (const a of actors) {
      const xy = drawActor(world, scene, a)
      if (a.active || (scene.last && a.player)) head = xy
    }
    if (world.rig) look.drawExtras(world, scene)
    else {
      if (scene.since(2) < 2.6) football(world, scene)
      flock(world, scene)
    }
    this.speech(head)
  }
}
