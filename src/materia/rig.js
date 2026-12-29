import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { Rig } from '../maqueta/rig.js'
import { maqueta } from '../maqueta/look.js'

// The city as a real material. The scene is lit as in the model, printed on a plate and then remade
// with brushstrokes, tiles or stitches. They are laid out in metres on the plane of the picture. An
// orthographic camera moves that plane without deforming it, so every piece stays glued to its street.
const marked = (m, alpha) => {
  // Low alpha marks the figures, what they throw and the danger lines: they get finer strokes than the city.
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      '#include <opaque_fragment>\n gl_FragColor.a = ' + alpha + ';',
    )
  }
  return m
}
export const skin = (options) => marked(new T.MeshPhongMaterial({ vertexColors: true, ...options }), '.5')
// Shop fronts, murals and lettering are made with the fine pieces too, so that they can be read.
export const sheet = (options, kind) => {
  const m = maqueta.sheet(options, kind)
  if (kind === 'ground') return m
  if (!options.transparent) return marked(m, '.66')
  return Object.assign(m, {
    blending: T.CustomBlending,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneMinusSrcAlphaFactor,
  })
}
export const vertex = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }'
// Shared by the three materials. `origin` and `span` are metres on the plane of the picture.
export const common = `
  uniform vec2 origin, span, texel;
  uniform float time;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec4 hash4(vec2 p) { vec4 q = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .27 + noise(p * 4.3 + 3.) * .15 + noise(p * 9.) * .08; }
  float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
  vec2 metres(vec2 uv) { return origin + (uv - .5) * span; }
  vec2 screen(vec2 p) { return (p - origin) / span + .5; }
`
// Sky and colour depend on the material. Both work with colours as seen on the screen.
const print = (sky, grade) => `
  varying vec2 v;
  uniform sampler2D tColor, tDepth;
  uniform float range, metre, rich, aspect;
  ${common}
  ${sky}
  ${grade}
  float far(vec2 p) { return texture2D(tDepth, p).r * range; }
  void main() {
    vec4 raw = texture2D(tColor, v);
    float z = far(v);
    if (z > range * .995) { gl_FragColor = vec4(clamp(sky(v), 0., 1.), 1.); return; }
    float shade = 0.;
    if (rich > .5) for (int i = 0; i < 10; i++) {
      float a = float(i) * 2.4, r = i < 5 ? .34 + .09 * float(i) : 1. + .34 * float(i - 5);
      vec2 o = vec2(cos(a), sin(a)) * r * metre * texel;
      float p = z - far(v + o), q = z - far(v - o);
      float s = clamp((clamp(p, -r, r * 1.6) + clamp(q, -r, r * 1.6)) / r, 0., 1.);
      shade += s * (max(abs(p), abs(q)) > r * 7. ? .25 : 1.);
    }
    vec3 col = raw.rgb * mix(vec3(1.), vec3(.5, .42, .56), clamp(shade * .135, 0., .9));
    col = (col * (1.06 * col + .12)) / (col * (.92 * col + .28) + .06);
    col = pow(clamp(col, 0., 1.), vec3(1. / 2.2));
    gl_FragColor = vec4(clamp(grade(col), 0., 1.), raw.a);
  }`

const right = new T.Vector3(),
  up = new T.Vector3(),
  gap = new T.Vector3(),
  centre = new T.Vector3(),
  home = new T.Vector3(-900, 0, -230)
export class Matter extends Rig {
  constructor(world, { sky, grade, light, finish }) {
    super(world, light)
    this.shelf.mark = true
    this.shared = {
      tPlate: { value: null },
      origin: { value: new T.Vector2() },
      span: { value: new T.Vector2(1, 1) },
      texel: { value: this.pass.uniforms.texel.value },
      time: { value: 0 },
      aspect: { value: 1 },
      unit: { value: 1 },
    }
    this.pass.dispose()
    Object.assign(this.pass.uniforms, this.shared)
    this.pass.vertexShader = vertex
    this.pass.fragmentShader = print(sky, grade)
    this.pass.needsUpdate = true
    this.finish = finish(this)
  }
  resize(ratio) {
    super.resize(ratio)
    const { width, height } = this.target
    this.plate?.dispose()
    this.plate = new T.WebGLRenderTarget(width, height, { depthBuffer: false })
    this.shared.tPlate.value = this.plate.texture
    this.shared.aspect.value = width / height
  }
  develop(r) {
    const { view, stop, x, z, w } = this.world
    view.matrixWorld.extractBasis(right, up, gap)
    // While the camera turns, the pieces turn around the centre of the picture.
    gap.setFromMatrixPosition(view.matrixWorld).sub(stop ? centre.set(x, 0, z) : home)
    this.shared.origin.value.set(gap.dot(right), gap.dot(up))
    this.shared.span.value.set(view.right - view.left, view.top - view.bottom)
    this.shared.time.value = performance.now() / 1000
    r.setRenderTarget(this.plate)
    this.quad.render(r)
    r.setRenderTarget(null)
    // CSS pixels per metre. On a slow machine the pieces are larger, so there are fewer of them.
    this.finish.render(r, w / (view.right - view.left) / (this.level > 1 ? 1.3 : 1))
  }
  dispose() {
    super.dispose()
    this.plate.dispose()
    this.finish.dispose()
  }
}
// A material made in a single pass over the plate.
export const surface = (fragment, metresPerPiece, smallest) => (rig) => {
  const mat = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader:
      'varying vec2 v; uniform sampler2D tPlate; uniform float unit, pixels;' + common + fragment,
    uniforms: { ...rig.shared, pixels: { value: 1 } },
    depthTest: false,
    depthWrite: false,
  })
  const quad = new FullScreenQuad(mat)
  return {
    render(r, density) {
      const unit = Math.max(metresPerPiece, smallest / density)
      mat.uniforms.unit.value = unit
      mat.uniforms.pixels.value = unit * density * (rig.level > 1 ? 1.3 : 1) * rig.density
      quad.render(r)
    },
    dispose() {
      mat.dispose()
      quad.dispose()
    },
  }
}
