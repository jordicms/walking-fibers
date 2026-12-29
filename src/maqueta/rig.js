import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { yaw } from '../world.js'
import { Shelf, shape } from './props.js'
import { figure, undead } from './figures.js'
import { ground, toy } from './materials.js'

const sunlight = new T.Vector3(-0.62, 1, 0.42).normalize()
const lens = {
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `
    varying vec2 v;
    uniform sampler2D tColor, tDepth;
    uniform vec2 texel;
    uniform float range, metre, blur, rich;
    uniform vec3 back;
    float far(vec2 p) { return texture2D(tDepth, p).r * range; }
    vec3 sharp(vec2 p) { return texture2D(tColor, p).rgb; }
    void main() {
      vec3 col = sharp(v);
      float dim = 0.;
      float z = far(v);
      if (z > range * .995) {
        // Studio backdrop behind the model.
        vec2 q = v - vec2(.62, .56);
        col = back * mix(1.12, .8, smoothstep(.0, .75, length(q)));
      } else if (rich > .5) {
        // Two radii of ambient occlusion. Opposite samples cancel out on any flat slope.
        float shade = 0.;
        for (int i = 0; i < 10; i++) {
          float a = float(i) * 2.4, r = i < 5 ? .34 + .09 * float(i) : 1. + .34 * float(i - 5);
          vec2 o = vec2(cos(a), sin(a)) * r * metre * texel;
          float p = z - far(v + o), q = z - far(v - o);
          float s = clamp((clamp(p, -r, r * 1.6) + clamp(q, -r, r * 1.6)) / r, 0., 1.);
          shade += s * (max(abs(p), abs(q)) > r * 7. ? .25 : 1.);
        }
        dim = clamp(shade / 10. * 1.35, 0., .9);
      }
      // Shallow focus, as in a close-up photograph of a miniature.
      float d = smoothstep(.27, .56, abs(v.y - .5)) * blur;
      if (d > .4) {
        vec3 sum = col; float n = 1.;
        for (int i = 1; i < 19; i++) {
          float a = float(i) * 2.39996, r = sqrt(float(i) / 19.) * d;
          sum += sharp(v + vec2(cos(a), sin(a)) * r * texel); n += 1.;
        }
        col = mix(col, sum / n, smoothstep(.4, 1.6, d));
      }
      col *= mix(vec3(1.), vec3(.5, .42, .5), dim);
      col = (col * (1.06 * col + .12)) / (col * (.92 * col + .28) + .06);
      col = mix(vec3(dot(col, vec3(.3, .6, .1))), col, 1.1);
      gl_FragColor = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), 1.);
    }`,
}

const parts = new Map()
function limbs(kind) {
  if (!parts.has(kind)) parts.set(kind, figure(kind))
  return parts.get(kind)
}
const base = new T.Matrix4(),
  joint = new T.Matrix4(),
  rot = new T.Matrix4(),
  move = new T.Matrix4(),
  grow = new T.Vector3()

// Three qualities. It starts at the best one and steps down when the frames take too long.
const qualities = [
  { ratio: 1.6, samples: 4, rich: 1, map: 2048 },
  { ratio: 1.1, samples: 2, rich: 0, map: 1024 },
  { ratio: 0.75, samples: 0, rich: 0, map: 1024 },
]
let worse = 0

export class Rig {
  facing = new Map()
  // Other looks reuse the figures and the sun with their own light, plastic and darkroom.
  constructor(
    world,
    { skin = toy, sky = '#cfe0ff', bounce = '#c79c7c', fill = 1.3, sun = '#ffe9c4', power = 2.75, from } = {},
  ) {
    this.world = world
    this.from = from ? new T.Vector3(...from).normalize() : sunlight
    const { renderer: r, scene } = world
    r.shadowMap.enabled = true
    r.shadowMap.type = T.PCFShadowMap
    r.localClippingEnabled = true
    scene.add(new T.HemisphereLight(sky, bounce, fill))
    this.sun = new T.DirectionalLight(sun, power)
    this.sun.castShadow = true
    this.sun.shadow.bias = -0.0009
    this.sun.shadow.radius = 2.4
    this.sun.shadow.intensity = 0.86
    scene.add(this.sun, this.sun.target)
    this.shelf = new Shelf(scene, skin)
    this.pass = new T.ShaderMaterial({
      ...lens,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tColor: { value: null },
        tDepth: { value: null },
        texel: { value: new T.Vector2() },
        range: { value: 220 },
        metre: { value: 30 },
        blur: { value: 0 },
        rich: { value: 1 },
        back: { value: new T.Color('#f3b79a') },
      },
    })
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
    const size = r.getDrawingBufferSize(new T.Vector2())
    this.target?.dispose()
    this.target = new T.WebGLRenderTarget(size.x, size.y, {
      type: T.HalfFloatType,
      samples: q.samples,
      depthTexture: new T.DepthTexture(size.x, size.y, T.UnsignedIntType),
    })
    const u = this.pass.uniforms
    u.tColor.value = this.target.texture
    u.tDepth.value = this.target.depthTexture
    u.texel.value.set(1 / size.x, 1 / size.y)
    u.rich.value = q.rich
    this.density = size.x / w
    const { map } = q
    if (this.sun.shadow.mapSize.x !== map) {
      this.sun.shadow.mapSize.set(map, map)
      this.sun.shadow.map?.dispose()
      this.sun.shadow.map = null
    }
  }
  get angle() {
    return this.world.stop?.a ?? yaw
  }
  // The figures lean back, away from the camera, so that the faces show from above.
  // `dir` is the heading in the plane of the map, in the same units as the game.
  person(kind, x, z, dir, size, pose = {}) {
    const { t = 0, walk = 0, lift = 0, glow = 1, behind = null, id, lean = 0.5, tint } = pose
    let heading = Math.PI / 2 - dir
    if (id != null) {
      const last = this.facing.get(id) ?? heading
      const gap = Math.atan2(Math.sin(heading - last), Math.cos(heading - last))
      heading = last + gap * 0.24
      this.facing.set(id, heading)
    }
    const cycle = t * 10.4,
      stride = Math.sin(cycle) * walk
    const bob = walk ? Math.abs(Math.cos(cycle)) * 0.09 * walk : Math.sin(t * 2.4) * 0.012
    const a = this.angle
    base.makeRotationAxis(new T.Vector3(Math.cos(a), 0, -Math.sin(a)), -lean)
    base.multiply(rot.makeRotationY(heading))
    base.multiply(rot.makeRotationZ((pose.roll ?? 0) + stride * 0.05))
    base.scale(grow.setScalar(size * 1.06))
    base.setPosition(x, lift + bob * size, z)
    const zombie = undead(kind)
    for (const [name, { pivot, geo }] of Object.entries(limbs(kind))) {
      joint.makeTranslation(...pivot)
      let rx = 0,
        rz = 0,
        ry = 0
      if (name === 'legL' || name === 'legR')
        rx = (name === 'legL' ? 1 : -1) * stride * 0.85 - (pose.sit ? 1.35 : 0)
      if (name === 'armL' || name === 'armR') {
        const s = name === 'armL' ? 1 : -1
        rx = -s * stride * 0.75
        rz = s * 0.16
        if (zombie) {
          rx = -1.38 + Math.sin(t * 5 + s) * 0.16
          rz = -s * 0.1
        }
        if (s < 0 && pose.aim) rx = -1.15
        if (pose.sit) rx = s < 0 ? -0.5 - (pose.cheers ?? 0) * 1.9 : -0.75
        if (pose.panic) {
          rx = Math.PI + Math.sin(t * 24 + s) * 0.35
          rz = s * 0.5
        }
      }
      if (name === 'head') {
        rx = -0.05 + Math.sin(cycle) * 0.05 * walk + (pose.nod ?? 0)
        rz = zombie ? 0.13 + 0.09 * Math.sin(t * 2.6) : Math.sin(t * 1.6) * 0.03
        ry = pose.look ?? 0
      }
      joint.multiply(rot.makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')))
      this.shelf.put(kind + ':' + name, () => geo, move.multiplyMatrices(base, joint), tint, glow, behind)
      if (name === 'armR' && pose.bottle) {
        move.multiply(rot.makeTranslation(-0.15, -0.55, 0.12))
        this.shelf.put('bottle', shape('bottle'), move)
      }
    }
  }
  begin() {
    this.staged = true
    this.shelf.begin()
    this.watch()
  }
  // Average of 30 frames in a row, below 35 per second.
  pace = { last: 0, sum: 0, n: 0 }
  watch() {
    const now = performance.now(),
      { pace } = this
    const dt = now - pace.last
    pace.last = now
    if (dt > 1000) return
    pace.sum += dt
    if (++pace.n < 30) return
    const slow = pace.sum / pace.n > 28
    pace.sum = pace.n = 0
    if (slow && this.level < 2) this.slower()
  }
  slower() {
    worse++
    this.resize(this.ratio)
  }
  render(blur = 1) {
    const { renderer: r, scene, view, x, z, w, h, scale } = this.world
    // The tour has no actors: put away those of the title.
    if (this.world.stop && !this.staged) this.shelf.begin()
    this.staged = false
    this.shelf.end()
    const span = Math.max(view.right, view.top / 0.72) * 1.05 + 7
    const box = this.sun.shadow.camera
    if (Math.abs(box.right - span) > 0.5) {
      Object.assign(box, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 190 })
      box.updateProjectionMatrix()
    }
    // Move the shadow map by whole texels so that the edges do not shimmer when running.
    const step = (2 * span) / this.sun.shadow.mapSize.x
    const side = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), this.from).normalize(),
      rise = new T.Vector3().crossVectors(this.from, side)
    const p = new T.Vector3(x, 0, z)
    const i = p.dot(side),
      j = p.dot(rise)
    p.addScaledVector(side, Math.round(i / step) * step - i).addScaledVector(
      rise,
      Math.round(j / step) * step - j,
    )
    this.sun.target.position.copy(p)
    this.sun.position.copy(p).addScaledVector(this.from, 95)
    const u = this.pass.uniforms
    u.metre.value = (w / (view.right - view.left)) * this.density
    u.blur.value = this.level ? 0 : 0.0085 * h * this.density * blur
    r.setRenderTarget(this.target)
    r.clear()
    r.render(scene, view)
    this.develop(r)
  }
  develop(r) {
    r.setRenderTarget(null)
    this.quad.render(r)
  }
  dispose() {
    this.target.dispose()
    this.quad.dispose()
    this.pass.dispose()
    this.sun.shadow.map?.dispose()
    ground.length = 0
  }
}
