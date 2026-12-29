import { sin, worldVector } from './world.js'
import { closest, landing, pieces, shout } from './weapons.js'
import { distance } from './game.js'
import { walkable } from './navigation.js'

// The hands of the player, and the marks on the street that show where the blow will land.
// It is the same drawing for every look, in dots of the size of its pixel.
const chest = 1.05
const white = '#fff6dc',
  gold = '#ffd24a',
  red = '#ff4b5c',
  mint = '#62f5d8',
  ink = '#120d23'
const tau = Math.PI * 2

export class Aim {
  mouse = null
  stick = null
  held = false
  key = false
  dir = 0
  far = 0.7
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
  }
  reset() {
    this.stick = null
    this.held = this.key = false
  }
  // { dir, reach, hold } in metres of the street.
  read(world, g) {
    const p = g.hero
    let hold = this.key || this.held
    if (this.stick) {
      const { u, v } = this.stick,
        force = Math.hypot(u, v)
      hold = force > 0.3
      if (hold) {
        const [x, z] = worldVector(u, v / sin)
        this.dir = Math.atan2(z, x)
        this.far = force
        // A thumb is not a mouse: it settles on whoever is almost in line.
        if (g.arms && !g.arms.blind && p.look !== 'pepe') {
          const near = g.targets.filter(
            (m) => Math.abs(gap(this.dir, Math.atan2(m.z - p.z, m.x - p.x))) < 0.19,
          )
          const m = closest(p, near, g.arms.range)
          if (m) this.dir = Math.atan2(m.z - p.z, m.x - p.x)
        }
      }
      return { dir: this.dir, reach: 2 + 10 * this.far, hold }
    }
    if (this.mouse) {
      const [x, y] = this.at(world, p.x, p.z, p.look === 'pepe' ? 0 : chest)
      const [dx, dz] = worldVector((this.mouse.x - x) / world.scale, (this.mouse.y - y) / (world.scale * sin))
      this.dir = Math.atan2(dz, dx)
      return { dir: this.dir, reach: Math.hypot(dx, dz), hold }
    }
    if (p.moving) this.dir = g.walk
    return { dir: this.dir, reach: 7, hold }
  }
  at(world, x, z, height = 0) {
    const [u, v] = world.project({ x, z })
    return [u, v - height * world.scale * Math.sqrt(1 - sin * sin)]
  }
  fit(world) {
    const block = world.rig.lens[0] / world.rig.cols
    const [w, h] = block ? world.lens : [world.w, world.h]
    const ratio = block ? 1 / block : Math.min(2, devicePixelRatio)
    const cols = Math.round(w * ratio),
      rows = Math.round(h * ratio)
    const { canvas } = this
    if (canvas.width !== cols || canvas.height !== rows) {
      canvas.width = cols
      canvas.height = rows
      Object.assign(canvas.style, {
        width: w + 'px',
        height: h + 'px',
        left: (world.w - w) / 2 + 'px',
        top: (world.h - h) / 2 + 'px',
        imageRendering: block ? 'pixelated' : '',
      })
    }
    this.ratio = ratio
    this.left = (w - world.w) / 2
    this.top = (h - world.h) / 2
    this.block = block
    this.fat = world.rig.fine > 1.3 ? 2 : 1
  }
  dot(x, y, tone, size = 1) {
    const { ctx: c } = this,
      u = (x + this.left) * this.ratio,
      v = (y + this.top) * this.ratio
    if (this.block) {
      const n = size + this.fat
      c.fillStyle = ink
      c.fillRect(Math.round(u) - 1, Math.round(v) - 1, n + 2, n + 2)
      c.fillStyle = tone
      c.fillRect(Math.round(u), Math.round(v), n, n)
      return
    }
    const r = (1.6 + size) * this.ratio
    c.beginPath()
    c.arc(u, v, r, 0, tau)
    c.fillStyle = tone
    c.strokeStyle = ink
    c.lineWidth = 1.3 * this.ratio
    c.stroke()
    c.fill()
  }
  line(world, p, dir, reach, tone, from = 1.4) {
    const x = Math.cos(dir),
      z = Math.sin(dir)
    let r = 0
    // Up to the wall, not beyond.
    while (r < reach && walkable(p.x + x * r, p.z + z * r)) r += 0.4
    for (let d = from; d <= Math.min(r, reach); d += 1.15)
      this.dot(...this.at(world, p.x + x * d, p.z + z * d, chest), tone, 1)
    return r
  }
  arc(world, p, r, tone, { from = 0, to = tau, turn = 0, step = 0.85, height = 0, size = 0 } = {}) {
    const n = Math.max(6, Math.round(((to - from) * r) / step))
    for (let i = 0; i < n + (to - from < tau ? 1 : 0); i++) {
      const a = from + turn + ((to - from) * i) / n
      this.dot(...this.at(world, p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, height), tone, size)
    }
  }
  bar(world, p, { value, hot }) {
    const [x, y] = this.at(world, p.x, p.z),
      { ctx: c, ratio: k } = this
    const n = (this.block ? 22 * this.fat : 46 * k) | 0,
      h = this.block ? 2 * this.fat : 5 * k,
      m = this.block ? 1 : 1.5 * k
    const u = Math.round((x + this.left) * k - n / 2),
      v = Math.round((y + this.top) * k + (this.block ? 9 * this.fat : 24 * k))
    c.fillStyle = ink
    c.fillRect(u - m, v - m, n + 2 * m, h + 2 * m)
    c.fillStyle = hot ? red : gold
    c.fillRect(u, v, Math.round(n * value), h)
  }
  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
  }
  draw(world, g, auto) {
    this.fit(world)
    this.clear()
    const p = g.hero,
      id = p.look,
      { ctx: c } = this
    const hold = g.aim?.hold,
      dir = g.aim?.dir ?? p.dir,
      tone = hold ? gold : white
    c.globalAlpha = hold ? 1 : 0.62
    if (auto) {
      // The game aims. Only what cannot be guessed is drawn.
    } else if (!id) {
      const arc = ((32 + g.ranks.fan * 12) * Math.PI) / 180
      this.arc(world, p, 9 + 2 * g.ranks.fan, tone, { from: dir - arc, to: dir + arc })
    } else if (id === 'rafa') {
      const { reach, arc } = shout(g),
        mark = g.charge === 1 ? red : tone
      for (const a of g.ranks.fan ? [dir, dir + Math.PI] : [dir]) {
        for (const s of [-arc, arc]) this.line(world, p, a + s, reach, mark, 1.6)
        this.arc(world, p, reach, mark, { from: a - arc, to: a + arc, height: chest, size: 1 })
      }
    } else if (id === 'pepe') {
      const spot = landing(g, { dir, reach: g.aim?.reach ?? 6 })
      const d = distance(p, spot)
      for (let i = 1; i < 9; i++) {
        const f = i / 9
        this.dot(
          ...this.at(
            world,
            p.x + (spot.x - p.x) * f,
            p.z + (spot.z - p.z) * f,
            1 + Math.sin(f * Math.PI) * Math.min(4.4, d * 0.5),
          ),
          tone,
          0,
        )
      }
      this.arc(world, spot, 3 + g.ranks.fan * 0.25, tone, { turn: g.t * 0.6, size: 1 })
    } else if (id === 'tu') this.line(world, p, dir, 12, g.jammed ? red : tone)
    else if (id === 'nico') this.line(world, p, dir, 15, tone)
    else if (id === 'javier') {
      const r = this.line(world, p, dir, 9.5, tone)
      if (r >= 9.5)
        this.arc(world, { x: p.x + Math.cos(dir) * 9.5, z: p.z + Math.sin(dir) * 9.5 }, 0.8, tone, {
          step: 0.6,
        })
    } else if (id === 'david') this.line(world, p, dir, 7, tone)
    else if (id === 'fede' && !g.shots.length) this.line(world, p, dir, 12, tone)
    c.globalAlpha = 1
    if (id === 'carlos') this.arc(world, p, 6.5, mint, { turn: g.t * 0.3, step: 1.5 })
    if (id === 'migue') {
      const spot = { x: p.x - Math.cos(g.walk) * 1.1, z: p.z - Math.sin(g.walk) * 1.1 }
      if (g.shots.length < pieces(g)) this.arc(world, spot, 0.7, tone, { step: 0.7 })
      for (const b of g.shots) this.arc(world, b, 1.5, b.lit ? red : mint, { step: 1.2, turn: g.t })
    }
    // Where he will come out of the dash, cutting.
    if (id === 'david' && g.nextDash <= g.t) {
      const a = p.moving ? g.walk : p.dir
      for (const s of [-0.9, 0.9])
        this.line(world, { x: p.x - Math.sin(a) * s, z: p.z + Math.cos(a) * s }, a, 5, mint, 1)
    }
    // The ball on the ground, and which way it is.
    const ball = id === 'fede' && g.shots.find((b) => b.loose)
    if (ball) {
      this.arc(world, ball, 1.9, mint, { turn: g.t * 2, size: 1 })
      const d = distance(p, ball)
      if (d > 3) this.line(world, p, Math.atan2(ball.z - p.z, ball.x - p.x), Math.min(3.4, d), mint, 1.5)
    }
    // Resting, the bar under the feet has nothing to say.
    const { gauge } = g,
      rest = ['tu', 'rafa', 'fede'].includes(id) ? 0 : 1
    if (gauge && id !== 'carlos' && (gauge.hot || gauge.value !== rest) && !(id === 'david' && gauge.hot))
      this.bar(world, p, gauge)
    if (this.mouse && !auto && !this.stick) {
      const { x, y } = this.mouse,
        s = this.block * this.fat || 3,
        r = (hold ? 3 : 4) * s
      for (const [u, v] of [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
      ])
        this.dot(x + u, y + v, hold ? red : white, 1)
    }
  }
}
const gap = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
