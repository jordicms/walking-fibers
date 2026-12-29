import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { pixel } from './look.js'
import { Rig } from './rig.js'
import { inkCube } from './palette.js'
import { footX, footY, hot, undead } from './sprites.js'
import { screenVector, sin } from '../world.js'
import { stage } from '../locations.js'
import * as glsl from './glsl-moderno.js'

// The 16 bits as they are remembered: the same drawings and the same inks, with the light, the water,
// the air and the punch that the console could not do.
const { max } = glsl
const many = 360,
  sheet = 1024
const still = matchMedia('(prefers-reduced-motion: reduce)')
const near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter }
const float = { type: T.HalfFloatType, depthBuffer: false }
const clock = { value: 0 }

// All the drawings in one texture. Glowing pixels are stored with an alpha of 80 %.
class Atlas {
  constructor() {
    this.canvas = document.createElement('canvas')
    this.canvas.width = this.canvas.height = sheet
    this.g = this.canvas.getContext('2d', { willReadFrequently: true })
    this.map = Object.assign(new T.CanvasTexture(this.canvas), {
      ...near,
      generateMipmaps: false,
      flipY: false,
    })
    this.reset()
  }
  reset() {
    this.g.clearRect(0, 0, sheet, sheet)
    this.slots = new Map()
    this.x = this.y = this.row = 0
  }
  slot(s, eyes) {
    let a = this.slots.get(s)
    if (a) return a
    const { width: w, height: h } = s
    if (this.x + w > sheet) {
      this.x = 0
      this.y += this.row + 1
      this.row = 0
    }
    if (this.y + h > sheet) this.reset()
    this.g.drawImage(s, this.x, this.y)
    if (eyes) {
      const k = h > 60 ? 2 : 1,
        img = this.g.getImageData(this.x, this.y, w, h),
        d = img.data
      for (let y = 17 * k; y < 23 * k; y++)
        for (let x = 15 * k; x < 24 * k; x++) {
          const i = (y * w + x) * 4
          if (hot.has('#' + [0, 1, 2].map((j) => d[i + j].toString(16).padStart(2, '0')).join('')))
            d[i + 3] = 204
        }
      this.g.putImageData(img, this.x, this.y)
    }
    a = [this.x, this.y, w, h]
    this.slots.set(s, a)
    this.x += w + 1
    this.row = Math.max(this.row, h)
    this.map.needsUpdate = true
    return a
  }
}

const colours = new Map()
// A drawing in blocks of 2 × 2, for the moment in which it falls apart.
function crumbs(s) {
  if (!colours.has(s)) {
    const k = s.height > 60 ? 4 : 2,
      d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data,
      list = []
    for (let y = 0; y < s.height; y += k)
      for (let x = 0; x < s.width; x += k) {
        const i = (y * s.width + x) * 4
        if (d[i + 3] > 100 && d[i] + d[i + 1] + d[i + 2] > 90)
          list.push([x, y, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`])
      }
    colours.set(s, list)
  }
  return colours.get(s)
}

class Modern extends Rig {
  static poor = 0
  people = []
  bits = []
  waves = []
  beams = []
  tails = new WeakMap()
  felt = new WeakSet()
  seen = new Map()
  blow = 0
  pain = 0
  constructor(world) {
    super(world)
    const low = document.createElement('canvas')
    this.floor = low.getContext('2d')
    this.atlas = new Atlas()
    const u = (this.u = {
      ...this.pass.uniforms,
      time: clock,
      lamp: { value: Array.from({ length: max }, () => new T.Vector4()) },
      glow: { value: Array.from({ length: max }, () => new T.Vector3()) },
      count: { value: 0 },
      eye: { value: new T.Vector3() },
      side: { value: new T.Vector3() },
      viewProjection: { value: new T.Matrix4() },
      size: { value: new T.Vector2() },
      span: { value: new T.Vector2(sheet, sheet) },
      metre: { value: 13 },
      rich: { value: 1 },
      squash: { value: 0.8 },
      hurt: { value: 0 },
      shake: { value: new T.Vector2() },
      wave: { value: Array.from({ length: 6 }, () => new T.Vector4()) },
      beam: { value: Array.from({ length: 4 }, () => new T.Vector4()) },
      beamTone: { value: Array.from({ length: 4 }, () => new T.Vector3()) },
      flip: { value: 0 },
      which: { value: 0 },
      tInk: { value: inkCube() },
      tAtlas: { value: this.atlas.map },
      ...Object.fromEntries(
        'tShade tLit tMirror tCity tFloor tCast tOver tFrame tNear tFar'
          .split(' ')
          .map((k) => [k, { value: null }]),
      ),
    })
    const plain = { depthTest: false, depthWrite: false, blending: T.NoBlending }
    const step = (fragmentShader, uniforms = u) =>
      new T.ShaderMaterial({ vertexShader: glsl.screen, fragmentShader, uniforms, ...plain })
    this.steps = {
      city: step(glsl.city),
      pools: step(glsl.pools),
      compose: step(glsl.compose),
      last: step(glsl.last),
      shrink: step(glsl.shrink, {
        tMap: { value: null },
        dot1: { value: new T.Vector2() },
        first: { value: 0 },
      }),
      blur: step(glsl.blur, { tMap: { value: null }, dot1: { value: new T.Vector2() } }),
      cast: new T.ShaderMaterial({ ...glsl.cast, uniforms: u, ...plain, side: T.DoubleSide }),
      shadow: new T.ShaderMaterial({
        ...glsl.shadow,
        uniforms: u,
        ...plain,
        side: T.DoubleSide,
        blending: T.CustomBlending,
        blendEquation: T.MaxEquation,
        blendSrc: T.OneFactor,
        blendDst: T.OneFactor,
      }),
    }
    const plane = new T.PlaneGeometry(1, 1)
    const geo = (this.geo = new T.InstancedBufferGeometry())
    geo.index = plane.index
    geo.setAttribute('position', plane.attributes.position)
    this.data = {}
    for (const [name, n] of Object.entries({
      rect: 4,
      cut: 4,
      foot: 4,
      state: 4,
      rim: 4,
      away0: 4,
      away1: 4,
      tone: 3,
    })) {
      const a = new T.InstancedBufferAttribute(new Float32Array(many * n), n).setUsage(T.DynamicDrawUsage)
      geo.setAttribute(name, a)
      this.data[name] = a
    }
    this.troupe = new T.Mesh(geo, this.steps.cast)
    this.troupe.frustumCulled = false
    this.set = new T.Scene().add(this.troupe)
    this.eyepiece = new T.Camera()
    this.last = new FullScreenQuad()
  }
  fit(stop) {
    const before = this.block
    super.fit(stop)
    if (before === this.block) return
    this.free()
    const { cols, rows, u } = this
    const flat = { depthBuffer: false, ...near }
    const t = (this.t = {
      shade: new T.WebGLRenderTarget(cols, rows, flat),
      lit: new T.WebGLRenderTarget(cols, rows, { ...float, ...near }),
      pools: new T.WebGLRenderTarget(cols, rows, { ...float, ...near }),
      cast: new T.WebGLRenderTarget(cols, rows, { ...float, ...near }),
      mirror: new T.WebGLRenderTarget(cols, rows, { ...float, ...near }),
      frame: new T.WebGLRenderTarget(cols, rows, { ...float, ...near }),
    })
    for (const [i, k] of [2, 5].entries())
      for (const n of 'ab')
        t[n + i] = new T.WebGLRenderTarget(Math.ceil(cols / k), Math.ceil(rows / k), float)
    this.floor.canvas.width = cols
    this.floor.canvas.height = rows
    this.floor.imageSmoothingEnabled = false
    u.size.value.set(cols, rows)
    const wrap = (c) => Object.assign(new T.CanvasTexture(c), { ...near, generateMipmaps: false })
    u.tFloor.value = wrap(this.floor.canvas)
    u.tOver.value = wrap(this.world.overlay)
    u.tShade.value = t.shade.texture
    u.tLit.value = t.lit.texture
    u.tMirror.value = t.mirror.texture
    u.tCast.value = t.cast.texture
    u.tFrame.value = t.frame.texture
    u.tNear.value = t.a0.texture
    u.tFar.value = t.a1.texture
    this.bits.length = 0
  }
  free() {
    for (const t of Object.values(this.t ?? {})) t.dispose()
    this.u.tFloor.value?.dispose()
    this.u.tOver.value?.dispose()
  }
  get lights() {
    return this.extra.concat(this.nearby).slice(0, max)
  }

  wipe() {
    this.people.length = this.beams.length = 0
    this.floor.clearRect(0, 0, this.cols, this.rows)
  }

  // ---- Characters. `s` is the drawing, [u, v] the feet on the screen.
  actor(
    s,
    u,
    v,
    { x, y = 0, z, foot = v, right = true, big = 1, white, alpha = 1, dim = 1, eyes, mode = 0, tone, ax, ay },
  ) {
    if (this.people.length >= many) return
    const k = (s.height > 60 ? 2 : 1) * big
    this.people.push({
      s,
      eyes,
      left: Math.round(u - (ax ?? footX * k)),
      top: Math.round(v - (ay ?? footY * k)),
      w: s.width * big,
      h: s.height * big,
      foot,
      right,
      x,
      y,
      z,
      white: white ? 1 : 0,
      alpha,
      dim,
      mode,
      tone,
    })
  }
  item(s, u, v, x, z, foot) {
    this.actor(s, u, v, { x, z, foot, mode: 2, ax: Math.floor(s.width / 2), ay: Math.floor(s.height / 2) })
  }
  // The two lamps that throw the longest shadows, and the edge that they light.
  pack(list) {
    const d = this.data,
      metre = this.u.metre.value
    this.people.forEach((p, i) => {
      const [a, b, w, h] = this.atlas.slot(p.s, p.eyes)
      d.rect.setXYZW(i, p.left, p.top, p.w, p.h)
      d.cut.setXYZW(i, a, b, p.right ? w : -w, h)
      d.foot.setXYZW(i, p.x, p.y, p.z, p.foot)
      d.state.setXYZW(i, p.white, p.alpha, p.mode, p.dim)
      d.rim.setXYZW(i, 0, 0, 0, 0)
      d.away0.setXYZW(i, 0, 0, 0, 0)
      d.away1.setXYZW(i, 0, 0, 0, 0)
      if (p.tone) return d.tone.setXYZ(i, ...p.tone)
      if (p.mode === 1) {
        d.rim.setXYZW(i, 1, -1, 1.5, 0)
        return d.tone.setXYZ(i, 1, 0.78, 0.6)
      }
      if (p.mode) return
      let one, two
      for (const l of list) {
        const x = p.x - l.x,
          z = p.z - l.z,
          far = Math.hypot(x, z),
          q = Math.hypot(far, l.y * 0.5) / l.r
        if (q >= 1 || far < 0.35) continue
        const e = { x: x / far, z: z / far, far, l, k: l.k * (1 - q * q) ** 2 }
        if (!one || e.k > one.k) {
          two = one
          one = e
        } else if (!two || e.k > two.k) two = e
      }
      const tall = (p.h / metre) * 0.62
      for (const [e, slot] of [
        [one, d.away0],
        [two, d.away1],
      ])
        if (e) {
          const long = Math.min(tall * 1.9, (tall * e.far) / Math.max(1.2, e.l.y - tall * 0.6))
          slot.setXYZW(i, e.x, e.z, Math.max(0.5, long), Math.min(1, e.k * 1.9) * (e === one ? 1 : 0.6))
        }
      if (one) {
        const [u, v] = screenVector(-one.x, -one.z)
        d.rim.setXYZW(
          i,
          Math.sign(Math.round(u * 1.4)),
          Math.sign(Math.round(v * 1.4)) || -1,
          Math.min(1.6, one.k * 2.2),
          0,
        )
        d.tone.setXYZ(i, ...one.l.c)
      }
    })
    this.geo.instanceCount = this.people.length
    for (const a of Object.values(d)) a.needsUpdate = true
  }

  // ---- What the blows leave behind. It only looks at the game, never touches it.
  watch(g, api) {
    const t = g.t,
      since = this.time ?? t
    this.dt = Math.min(0.05, Math.max(0, t - since))
    if (t < since || t - since > 1) {
      this.bits.length = this.waves.length = 0
      this.seen.clear()
    }
    this.time = t
    const quiet = still.matches
    for (const f of g.fx) {
      if (this.felt.has(f)) continue
      this.felt.add(f)
      if (f.type === 'pop') {
        // The rules do not say who has fallen. It is whoever was there in the last frame.
        let who,
          best = 2.5
        for (const m of this.seen.values()) {
          const d = Math.hypot(m.x - f.x, m.z - f.z)
          if (d < best) [who, best] = [m, d]
        }
        if (who) this.shatter(who, g.hero)
        this.blow = Math.max(this.blow, f.big ? 3.2 : 0.8)
        if (f.big) this.waves.push({ x: f.x, z: f.z, at: t, life: 0.45, r: 6, k: 4 })
      }
      if (f.type === 'pulse') this.waves.push({ x: f.x, z: f.z, at: t, life: 0.44, r: f.r, k: 4 })
      if (f.type === 'bass') {
        this.waves.push({ x: f.x, z: f.z, at: t, life: 0.5, r: f.r * 1.8, k: 5 })
        this.blow = Math.max(this.blow, 3.5)
      }
      if (f.type === 'cone') this.waves.push({ x: f.x, z: f.z, at: t, life: 0.3, r: f.reach, k: 1.8 })
      if (f.type === 'hit') this.sparks(f)
      if (f.type === 'damage') {
        this.blow = 5
        this.pain = 1
      }
    }
    this.seen.clear()
    for (const m of g.mobs) this.seen.set(m, { x: m.x, z: m.z, s: m.shown, right: m.facing })
    this.blow *= Math.exp(-this.dt * 9)
    this.pain *= Math.exp(-this.dt * 10)
    const k = quiet ? 0 : Math.round(this.blow)
    this.u.shake.value.set(k && Math.round(Math.sin(t * 91) * k), k && Math.round(Math.cos(t * 73) * k * 0.7))
    this.u.hurt.value = quiet ? 0 : this.pain
    this.waves = quiet ? [] : this.waves.filter((w) => t - w.at < w.life)
    this.api = api
  }
  note(m, s, right) {
    const a = this.seen.get(m)
    if (a) Object.assign(a, { s, right })
  }
  shatter({ x, z, s, right }, hero) {
    if (!s) return
    const k = s.height > 60 ? 4 : 2,
      m = k / 2,
      [u, v] = screenVector(x - hero.x, z - hero.z),
      far = Math.hypot(u, v) || 1
    for (const [a, b, tone] of crumbs(s)) {
      if (this.bits.length > 900) break
      const px = (right ? a : s.width - a) - footX * m,
        py = footY * m - b
      this.bits.push({
        x,
        z,
        tone,
        u: px,
        v: 0,
        h: py,
        du: (u / far) * (34 + Math.random() * 40) + px * 1.6 + (Math.random() - 0.5) * 26,
        dv: (v / far) * (18 + Math.random() * 22) + (Math.random() - 0.5) * 14,
        dh: 30 + Math.random() * 75 + py * 0.6,
        wait: ((footY * m - py) / (footY * m)) * 0.05,
        size: k,
        life: 0.35 + Math.random() * 0.65,
        ember: Math.random() < 0.16,
      })
    }
  }
  sparks(f) {
    for (let i = 0; i < 7 && this.bits.length < 1100; i++) {
      const a = Math.random() * 7
      this.bits.push({
        x: f.x,
        z: f.z,
        tone: i % 2 ? '#fff0a8' : '#f5a34a',
        u: 0,
        v: 0,
        h: 22,
        du: Math.cos(a) * 90,
        dv: Math.sin(a) * 40,
        dh: 20 + Math.random() * 60,
        wait: 0,
        size: 1,
        life: 0.25 + Math.random() * 0.25,
      })
    }
  }
  // Shards, trails and the small life of the night, on the upper layer.
  after(g, t) {
    const { px, at } = this.api,
      dt = this.dt
    this.bits = this.bits.filter((b) => {
      if (b.wait > 0) b.wait -= dt
      else {
        b.life -= dt
        b.dh -= 260 * dt
        b.u += b.du * dt
        b.v += b.dv * dt
        b.h += b.dh * dt
        if (b.h < 0) {
          b.h = 0
          b.dh *= -0.38
          b.du *= 0.5
          b.dv *= 0.5
        }
      }
      if (b.life <= 0) return false
      const [u, v] = at(b.x, 0, b.z)
      const s = b.life < 0.2 ? Math.max(1, b.size - 1) : b.size
      px(b.ember && b.life < 0.6 ? '#5fe0c6' : b.tone, u + b.u, v + b.v - b.h - s, s, s)
      return true
    })
    for (const b of [...(g.shots ?? []), ...g.missiles, ...g.discs]) {
      const y = b.id === 'migue' ? 0 : (b.height ?? 1.1)
      const list = this.tails.get(b) ?? []
      list.push([b.x, y, b.z])
      if (list.length > 9) list.shift()
      this.tails.set(b, list)
      const tone = { tu: '#5fe0c6', nico: '#c6d3e3', migue: '#ff3b4e' }[b.id] ?? '#f5a34a'
      list.forEach((p, i) => {
        if (i > list.length - 3) return
        const [u, v] = at(...p),
          s = i > 5 ? 3 : i > 2 ? 2 : 1
        if (i > 2 || i & 1) px(tone, u - (s >> 1), v - (s >> 1), s, s)
      })
    }
    this.night(t, this.api)
  }
  // Moths around the lamps and fireflies over the ground.
  night(t, { px, at }) {
    const { cols, rows } = this
    this.nearby.slice(0, 14).forEach((l, i) => {
      if (l.y < 3) return
      for (let j = 0; j < 3; j++) {
        const a = t * (2.1 + j * 0.7) + i * 2 + j * 2.4
        const [u, v] = at(
          l.x + Math.cos(a) * (0.5 + 0.3 * j),
          l.y - 0.3 + Math.sin(a * 1.7) * 0.4,
          l.z + Math.sin(a * 1.3) * 0.7,
        )
        if (u > 0 && v > 0 && u < cols && v < rows) px((t * 14 + j) & 1 ? '#fffbe6' : '#fdcf6b', u, v)
      }
    })
    const step = 7,
      { x, z } = this.world
    for (let i = -4; i <= 4; i++)
      for (let j = -3; j <= 3; j++) {
        const a = Math.floor(x / step) + i,
          b = Math.floor(z / step) + j,
          h = Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1
        if (h > 0.5) continue
        const pulse = Math.sin(t * 1.6 + h * 60)
        if (pulse < 0.1) continue
        const [u, v] = at(
          (a + h * 2) * step + Math.sin(t * 0.5 + h * 40) * 1.6,
          1.2 + Math.sin(t * 0.8 + h * 90) * 0.7,
          (b + ((h * 7) % 1)) * step + Math.cos(t * 0.4 + h * 30) * 1.4,
        )
        px(pulse > 0.6 ? '#cfe57f' : '#479450', u, v)
      }
  }
  spotlight(from, to, tone) {
    this.beams.push({ from, to, tone })
  }

  // ---- The picture. The figures are drawn right after the town, so it waits for them inside the same frame.
  render(time = 0) {
    clock.value = time
    super.render(time)
  }
  develop() {
    this.shown = this.lights
    if (this.waiting) return
    this.waiting = true
    queueMicrotask(() => {
      this.waiting = false
      if (!this.gone) this.flush()
    })
  }
  pace = { last: 0, sum: 0, n: 0 }
  // Without spare power, it gives up the shadows of the lamps first and the reflections later.
  measure() {
    const now = performance.now(),
      { pace } = this,
      dt = now - pace.last
    pace.last = now
    if (dt > 1000) return
    pace.sum += dt
    if (++pace.n < 45) return
    if (pace.sum / pace.n > 28) Modern.poor++
    pace.sum = pace.n = 0
  }
  flush() {
    const { u, t, steps, world } = this,
      { renderer: r, view, stop } = world
    this.measure()
    const level = Modern.poor + (world.light ? 1 : 0),
      rich = level < 2
    u.rich.value = level ? 0 : 1
    u.metre.value = (view.zoom * world.lens[0]) / (view.right - view.left) / this.block
    u.squash.value = stop ? Math.sin(stop.tilt) : sin
    u.viewProjection.value.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)
    u.eye.value.setFromMatrixColumn(view.matrixWorld, 2)
    u.side.value.setFromMatrixColumn(view.matrixWorld, 0)
    const list = this.shown
    u.count.value = list.length
    list.forEach((l, i) => {
      u.lamp.value[i].set(l.x, l.y, l.z, l.r)
      u.glow.value[i].set(l.c[0] * l.k, l.c[1] * l.k, l.c[2] * l.k)
    })
    const dot = (x, y, z) => this.dot(world.place(x, y, z))
    for (let i = 0; i < 6; i++) {
      const w = this.waves[this.waves.length - 1 - i]
      if (!w || stop) {
        u.wave.value[i].w = 0
        continue
      }
      const k = (this.time - w.at) / w.life,
        [a, b] = dot(w.x, 0, w.z)
      u.wave.value[i].set(a, this.rows - b, w.r * u.metre.value * Math.min(1, 0.15 + k), w.k * (1 - k))
    }
    for (let i = 0; i < 4; i++) {
      const b = this.beams[i]
      u.beamTone.value[i].set(...(b?.tone ?? [0, 0, 0]))
      if (!b) continue
      const [x, y] = dot(...b.from),
        [p, q] = dot(...b.to)
      u.beam.value[i].set(x, this.rows - y, p, this.rows - q)
    }
    this.pack(list)
    u.tFloor.value.needsUpdate = u.tOver.value.needsUpdate = true

    const back = r.getClearColor(new T.Color()),
      solid = r.getClearAlpha()
    r.setClearColor(0, 0)
    const troupe = (material, target) => {
      this.troupe.material = material
      r.setRenderTarget(target)
      r.clear()
      if (this.people.length) r.render(this.set, this.eyepiece)
    }
    const auto = r.autoClear
    r.autoClear = false
    r.setRenderTarget(t.shade)
    r.clear()
    if (this.people.length) {
      this.troupe.material = steps.shadow
      for (const n of [0, 1]) {
        u.which.value = n
        r.render(this.set, this.eyepiece)
      }
    }
    u.flip.value = 0
    troupe(steps.cast, t.cast)
    u.flip.value = 1
    if (rich) troupe(steps.cast, t.mirror)
    const pass = (material, target) => {
      this.last.material = material
      r.setRenderTarget(target)
      this.last.render(r)
    }
    pass(steps.city, t.lit)
    if (rich) pass(steps.pools, t.pools)
    u.tCity.value = (rich ? t.pools : t.lit).texture
    pass(steps.compose, t.frame)
    let from = t.frame
    for (const i of [0, 1]) {
      const a = t['a' + i],
        b = t['b' + i]
      const s = steps.shrink.uniforms
      s.tMap.value = from.texture
      s.dot1.value.set(1 / from.width, 1 / from.height)
      s.first.value = i ? 0 : 0.62
      pass(steps.shrink, a)
      const q = steps.blur.uniforms
      for (const [src, dst, x, y] of [
        [a, b, 1, 0],
        [b, a, 0, 1],
      ]) {
        q.tMap.value = src.texture
        q.dot1.value.set(x / a.width, y / a.height)
        pass(steps.blur, dst)
      }
      from = a
    }
    pass(steps.last, null)
    r.autoClear = auto
    r.setClearColor(back, solid)
    this.wipe()
  }
  dispose() {
    this.gone = true
    this.free()
    this.atlas.map.dispose()
    this.geo.dispose()
    this.last.dispose()
    for (const m of Object.values(this.steps)) m.dispose()
    super.dispose()
  }
}

// Leaves that move with the breeze, one pixel at a time.
const leaves = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
leaves.onBeforeCompile = (s) => {
  s.uniforms.time = clock
  s.vertexShader =
    'uniform float time;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
    float bend = max(position.y - 2., 0.), gust = .6 + .4 * sin(time * .31 + position.x * .05);
    transformed.x += sin(time * 1.5 + position.x * .35 + position.z * .2) * bend * .075 * gust;
    transformed.y += sin(time * 2.3 + position.x * 1.3 + position.z) * bend * .030 * gust;`,
    )
}

export const moderno = {
  ...pixel,
  id: 'moderno',
  base: 'pixel',
  name: '16 bits HD',
  flat: true,
  bunting: 3,
  leaves,
  rig: (world) => new Modern(world),
  sprite: (kind) => moderno.album.sprites[kind],
}
