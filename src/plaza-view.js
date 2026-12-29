import { onPlaza } from './locations.js'
import { smooth } from './plaza.js'
import { look } from './look.js'

const mix = (from, to, n) => from + (to - from) * n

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
    const zoom = Math.max(baseScale, Math.min(w / (tight ? 11.8 : 21.6), h / 13.7))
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
    const { w, h } = world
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
    if (below) {
      const base = Math.min(x + bw - 46, Math.max(x + bw * 0.51, head.x + 2 * s))
      look.tail(world, [base, y], [head.x + s * 0.65, head.y + s * 0.78])
    } else look.tail(world, [start, y + bh], [head.x, tip])
  }
  draw() {
    const { world, scene } = this
    this.frameCamera()
    const { ctx: c, w, h } = world
    c.clearRect(0, 0, w, h)
    world.rig.begin()
    const actors = scene.actors().sort((a, b) => world.project(a)[1] - world.project(b)[1])
    let head
    for (const a of actors) {
      const xy = look.drawPerson(world, scene, a)
      if (a.active || (scene.last && a.player)) head = xy
    }
    look.drawExtras(world, scene)
    this.speech(head)
  }
}
