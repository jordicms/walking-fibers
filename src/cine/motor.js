import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { maqueta } from '../maqueta/look.js'
import { Rig } from '../maqueta/rig.js'
import { cast, undead } from '../maqueta/figures.js'
import { lamps } from '../pixel/lights.js'
import { light, mirror, shrink, blur, develop, vertex } from './glsl.js'
import { clips, pose } from './elenco.js'
import { dress } from './vestuario.js'

// Every material writes what it is, not how it looks: light received, colour and slope.
// The light, the air and the finish are worked out later, at once for the whole picture.
function record(m, code) {
  const flatOne = m.isMeshBasicMaterial
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `layout(location = 1) out highp vec4 outTint;
        layout(location = 2) out highp vec4 outNormal;
        #include <common>`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float most = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b), shine = max(most - 1., 0.);
        if (most > 1.) diffuseColor.rgb /= most;`,
      )
      .replace(
        '#include <opaque_fragment>',
        flatOne
          ? `outTint = vec4(sqrt(diffuseColor.rgb), diffuseColor.a);
            outNormal = vec4(0.);
            gl_FragColor = vec4(.5, ${(m.userData.aura ?? 1.2).toFixed(2)} / 8., ${code.toFixed(2)}, diffuseColor.a);`
          : `outTint = vec4(sqrt(diffuseColor.rgb), diffuseColor.a);
            outNormal = vec4(inverseTransformDirection(normal, viewMatrix) * .5 + .5, diffuseColor.a);
            gl_FragColor = vec4(dot(reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(.004)), vec3(.3333)), shine / 8., ${code.toFixed(2)}, diffuseColor.a);`,
      )
      .replace('#include <tonemapping_fragment>', '')
      .replace('#include <colorspace_fragment>', '')
  }
  m.customProgramCacheKey = () => 'record' + code + (m.userData.aura ?? '')
  return m
}
const both = { side: T.DoubleSide, shadowSide: T.DoubleSide }
export const solid = record(
  new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...both }),
  0.25,
)
// The church and the trees keep their own marks: no tiles on a palm tree.
export const smooth = record(new T.MeshLambertMaterial({ vertexColors: true, ...both }), 0.32)
const leaves = record(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...both }), 0.42)
export function tree(...args) {
  const mesh = maqueta.tree(...args)
  mesh.material = leaves
  return mesh
}
export const actor = record(new T.MeshLambertMaterial({ vertexColors: true, ...both }), 1)
export const sheet =
  (shine = {}) =>
  (options, kind) => {
    const m = new T.MeshLambertMaterial(options)
    if (shine[kind]) m.color.setScalar(shine[kind])
    return record(m, kind === 'ground' ? 0 : 0.5)
  }

const max = 30
const qualities = [
  { ratio: 1.5, samples: 4, rich: 1, map: 2048 },
  { ratio: 1.1, samples: 2, rich: 1, map: 1024 },
  { ratio: 0.8, samples: 0, rich: 0, map: 1024 },
]
let worse = 0
const matrix = new T.Matrix4(),
  rot = new T.Matrix4(),
  grow = new T.Vector3()

export class Motor extends Rig {
  extra = []
  constructor(world, theme) {
    super(world, {
      skin: actor,
      fill: 0,
      sun: '#ffffff',
      power: Math.PI,
      from: theme.sun ?? [-0.62, 1, 0.42],
    })
    this.theme = theme
    this.sun.shadow.intensity = 1
    this.sun.shadow.radius = theme.soft ?? 2.4
    this.shelf.shadow = record(this.shelf.shadow, 1)
    this.shelf.glass = () => {
      const m = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide })
      m.userData.aura = theme.aura
      return record(m, 0)
    }
    this.bodies = new Map()
    const old = this.pass.uniforms
    this.pass.dispose()
    this.quad.dispose()
    const pick = (o) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]))
    this.g = {
      ...pick({
        tData: null,
        tTint: null,
        tNormal: null,
        tDepth: null,
        time: 0,
        inverseView: new T.Matrix4(),
        eye: new T.Vector3(),
        hero: new T.Vector3(),
        aspect: 1,
      }),
      texel: old.texel,
      range: old.range,
      metre: old.metre,
      rich: old.rich,
      blur: old.blur,
    }
    const make = (fragmentShader, extra = {}) =>
      new T.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader,
        uniforms: { ...this.g, ...pick(extra) },
        depthTest: false,
        depthWrite: false,
      })
    this.pass = make(light(max, theme.light), {
      lamp: Array.from({ length: max }, () => new T.Vector4()),
      glow: Array.from({ length: max }, () => new T.Vector3()),
    })
    this.steps = {
      mirror: theme.mirror && make(mirror, { tLight: null, viewProjection: new T.Matrix4() }),
      shrink: make(shrink, { tMap: null, dot1: new T.Vector2(), first: 0 }),
      blur: make(blur, { tMap: null, dot1: new T.Vector2() }),
      develop: make(develop(theme.finish), {
        tLight: null,
        tGlow0: null,
        tGlow1: null,
        tGlow2: null,
        tGlow3: null,
        bloom: theme.bloom ?? 0.5,
      }),
    }
    this.quad = new FullScreenQuad(this.pass)
  }
  resize(ratio) {
    const { renderer: r, w, h, light, canvas } = this.world
    this.ratio = ratio
    this.level = Math.min(2, (light ? 1 : 0) + worse)
    const q = qualities[this.level]
    r.setPixelRatio(Math.min(q.ratio, ratio))
    r.setSize(w, h, false)
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
    const { x, y } = r.getDrawingBufferSize(new T.Vector2())
    this.drop()
    this.target = new T.WebGLRenderTarget(x, y, {
      count: 3,
      samples: q.samples,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
      depthTexture: new T.DepthTexture(x, y, T.UnsignedIntType),
    })
    const hdr = (a, b) => new T.WebGLRenderTarget(a, b, { type: T.HalfFloatType, depthBuffer: false })
    this.lit = hdr(x, y)
    this.wet = this.steps.mirror && hdr(x, y)
    this.glows = [2, 4, 8, 16].map((k) =>
      [0, 1].map(() => hdr(Math.max(2, Math.ceil(x / k / 2)), Math.max(2, Math.ceil(y / k / 2)))),
    )
    const g = this.g
    ;[g.tData.value, g.tTint.value, g.tNormal.value] = this.target.textures
    g.tDepth.value = this.target.depthTexture
    g.texel.value.set(1 / x, 1 / y)
    g.rich.value = q.rich
    g.aspect.value = x / y
    this.density = x / w
    if (this.sun.shadow.mapSize.x !== q.map) {
      this.sun.shadow.mapSize.set(q.map, q.map)
      this.sun.shadow.map?.dispose()
      this.sun.shadow.map = null
    }
  }
  drop() {
    for (const t of [this.target, this.lit, this.wet, ...(this.glows ?? []).flat()]) t?.dispose()
  }
  slower() {
    worse++
    this.resize(this.ratio)
  }
  light(x, y, z, r, color, k = 1) {
    const c = new T.Color(color)
    this.extra.push({ x, y, z, r, c: [c.r, c.g, c.b], k })
  }
  begin() {
    this.extra.length = 0
    super.begin()
  }
  // One body per kind and frame. The player's own is worked out afresh every time.
  figure(kind, low, top, own) {
    const { bodies, theme } = this
    if (!bodies.has(kind)) bodies.set(kind, dress(kind, theme))
    const body = bodies.get(kind)
    const lod = this.level > 1 ? 1 : 0
    const n = own ? 0 : (theme.frames ?? 20)
    const snap = ([name, phase]) => [name, own ? phase : Math.floor((((phase % 1) + 1) % 1) * n) / n]
    const a = snap(low),
      b = top && snap(top)
    const key = own ? 'own:' + kind + lod : [kind, lod, ...a, ...(b ?? [])].join()
    const build = () => {
      const f = pose(body, a, b, theme.head ?? 1.2)
      const geo = new T.BufferGeometry().setIndex(body.index[lod])
      geo.setAttribute('position', new T.BufferAttribute(f.pos, 3))
      geo.setAttribute('normal', new T.BufferAttribute(f.nor, 4, true))
      geo.setAttribute('color', body.color)
      return geo
    }
    if (own) {
      const { position, normal } = this.shelf.bin(key, build).geometry.attributes
      pose(body, a, b, theme.head ?? 1.2, { pos: position.array, nor: normal.array })
      position.needsUpdate = normal.needsUpdate = true
    }
    return [key, build]
  }
  person(kind, x, z, dir, size, p = {}) {
    const { t = 0, walk = 0, lift = 0, glow = 1, behind = null, id, tint } = p
    let heading = Math.PI / 2 - dir
    if (id != null) {
      const last = this.facing.get(id) ?? heading
      heading = last + Math.atan2(Math.sin(heading - last), Math.cos(heading - last)) * 0.24
      this.facing.set(id, heading)
    }
    const dead = undead(kind),
      heavy = kind === 'tren' || kind === 'boss'
    const beat = (name, speed = 1) => [name, (t * speed) / clips[name].length]
    let low, top
    if (p.sit) {
      low = beat('sit')
      top = p.bottle ? beat('drink', 0.8) : beat('talk')
    } else if (kind === 'robe') {
      low = beat('dance', 0.8)
      top = ['ready', t * 0.5]
    } else if (dead)
      low = walk
        ? heavy
          ? beat('lurch', 1.1)
          : beat('shamble', 1.45)
        : p.roll
          ? beat('scratch', 1.6)
          : beat('zidle')
    else if (p.panic) low = beat('sprint')
    else if (p.cheers === 1) low = beat('cheer')
    else {
      low = walk ? beat('run', 1.12) : beat('idle')
      if (p.aim) top = beat('aim')
      if (p.cheers) low = beat('chat')
    }
    const { theme } = this
    const [key, build] = this.figure(kind, low, top, id === 'hero')
    const a = this.angle,
      lean = Math.min(p.lean ?? 0.3, theme.lean ?? 0.22)
    matrix.makeRotationAxis(grow.set(Math.cos(a), 0, -Math.sin(a)), -lean)
    matrix.multiply(rot.makeRotationY(heading))
    matrix.scale(grow.setScalar(size * (theme.size ?? 1.62)))
    matrix.setPosition(x, lift, z)
    this.shelf.put(key, build, matrix, tint, glow, behind)
  }
  develop(r) {
    const { world, g, steps, quad, theme } = this
    const { view, x, z, stop } = world
    const now = (performance.now() / 1000) % 3600
    g.time.value = now
    g.inverseView.value.multiplyMatrices(view.matrixWorld, view.projectionMatrixInverse)
    g.eye.value.setFromMatrixColumn(view.matrixWorld, 2)
    g.hero.value.set(x, stop ? -1 : 0, z)
    const reach = stop ? 75 : 40
    if (this.nearX == null || Math.hypot(this.nearX - x, this.nearZ - z) > 2 || this.nearStop !== stop) {
      Object.assign(this, { nearX: x, nearZ: z, nearStop: stop })
      this.nearby = (theme.lamps ?? lamps)
        .map((l, i) => ({ l: { ...l, i }, d: Math.hypot(l.x - x, l.z - z) }))
        .filter((o) => o.d < reach)
        .sort((p, q) => p.d - q.d)
        .slice(0, max)
        .map((o) => o.l)
    }
    const u = this.pass.uniforms,
      list = this.extra.concat(this.nearby)
    for (let i = 0; i < max; i++) {
      const l = list[i]
      if (!l) {
        u.lamp.value[i].w = 0
        continue
      }
      // Fire flickers, a tube light only now and then.
      const k = l.k * (l.i == null ? 1 : (theme.flicker?.(l, now) ?? 1))
      u.lamp.value[i].set(l.x, l.y, l.z, l.r)
      u.glow.value[i].set(l.c[0] * k, l.c[1] * k, l.c[2] * k)
    }
    const run = (material, target) => {
      quad.material = material
      r.setRenderTarget(target)
      quad.render(r)
    }
    run(this.pass, this.lit)
    let picture = this.lit.texture
    if (this.wet && this.level < 2) {
      steps.mirror.uniforms.tLight.value = picture
      steps.mirror.uniforms.viewProjection.value.multiplyMatrices(
        view.projectionMatrix,
        view.matrixWorldInverse,
      )
      run(steps.mirror, this.wet)
      picture = this.wet.texture
    }
    let from = picture
    this.glows.forEach(([a, b], i) => {
      const s = steps.shrink.uniforms,
        m = steps.blur.uniforms
      s.tMap.value = from
      s.dot1.value.set(1 / a.width / 2, 1 / a.height / 2)
      s.first.value = i ? 0 : (theme.threshold ?? 1)
      run(steps.shrink, a)
      m.tMap.value = a.texture
      m.dot1.value.set(1 / a.width, 0)
      run(steps.blur, b)
      m.tMap.value = b.texture
      m.dot1.value.set(0, 1 / a.height)
      run(steps.blur, a)
      from = a.texture
      steps.develop.uniforms['tGlow' + i].value = a.texture
    })
    steps.develop.uniforms.tLight.value = picture
    run(steps.develop, null)
  }
  dispose() {
    this.drop()
    for (const m of [this.pass, ...Object.values(this.steps)]) m?.dispose?.()
    this.quad.dispose()
    this.sun.shadow.map?.dispose()
  }
}

// Studio portraits with the light of each genre.
export function studio(theme, { back, key = '#fff0d8', rim = '#88a8ff', fill = '#707890' }) {
  const crew = cast.slice(0, 9),
    horde = cast.slice(9)
  const canvas = document.createElement('canvas')
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
  r.setSize(288, 288, false)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50)
  const lights = [
    [key, 3.4, -3, 3, 5],
    [rim, 4.5, 4, 3, -3],
    [rim, 2.5, -4, 2, -3],
  ].map(([c, k, x, y, z]) => {
    const l = new T.DirectionalLight(c, k)
    l.position.set(x, y, z)
    return l
  })
  scene.add(new T.HemisphereLight(fill, '#302430', 1.6), ...lights)
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 14,
    specular: '#332e2c',
  })
  const shot = (kind, y, half, high, clip, turn) => {
    const body = dress(kind, theme),
      f = pose(body, clip, null, 1.12)
    const geo = new T.BufferGeometry().setIndex(body.index[0])
    geo.setAttribute('position', new T.BufferAttribute(f.pos, 3))
    geo.setAttribute('normal', new T.BufferAttribute(f.nor, 4, true))
    geo.setAttribute('color', body.color)
    const mesh = new T.Mesh(geo, mat)
    mesh.rotation.y = turn
    scene.add(mesh)
    Object.assign(camera, { left: -half, right: half, top: half, bottom: -half })
    camera.position.set(0, y + 0.2, 8)
    camera.lookAt(0, y, 0)
    camera.updateProjectionMatrix()
    r.render(scene, camera)
    scene.remove(mesh)
    geo.dispose()
    const copy = document.createElement('canvas')
    copy.width = 288
    copy.height = high
    copy.getContext('2d').drawImage(canvas, 0, (high - 288) / 2)
    return copy
  }
  const faces = document.createElement('canvas')
  faces.width = faces.height = 864
  const c = faces.getContext('2d')
  crew.forEach((kind, i) => {
    const x = (i % 3) * 288,
      y = Math.floor(i / 3) * 288
    back(c, x, y, 288, i)
    c.drawImage(shot(kind, 1.66, 0.29, 288, ['idle', 0.2], 0.28), x, y)
  })
  const sprites = Object.fromEntries(horde.map((k) => [k, shot(k, 1.0, 1.12, 264, ['zidle', 0.3], 0.4)]))
  r.dispose()
  r.forceContextLoss()
  return { canvas: faces, faces: faces.toDataURL('image/jpeg', 0.9), sprites }
}
