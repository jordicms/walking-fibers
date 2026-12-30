import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { screenVector, worldVector, sin } from '../world.js'
import { inkCube } from './palette.js'
import { lamps } from './lights.js'
import { native } from './scale.js'
import { AdaptiveQuality } from './quality.js'

const max = 26
export const shader = {
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
  fragmentShader: `
    varying vec2 v;
    uniform sampler2D tColor, tDepth;
    uniform highp sampler3D tInk;
    uniform vec2 texel;
    uniform mat4 inverseView;
    uniform vec4 lamp[${max}];
    uniform vec3 glow[${max}];
    uniform float time, sky;
    uniform vec2 moon;
    vec3 spot(vec2 p) {
      vec4 w = inverseView * vec4(p * 2. - 1., texture2D(tDepth, p).r * 2. - 1., 1.);
      return w.xyz / w.w;
    }
    float bayer(vec2 p) {
      ivec2 q = ivec2(mod(p, 4.));
      int i = q.x + q.y * 4;
      int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
      return (float(m[i]) + .5) / 16. - .5;
    }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() {
      vec2 cell = floor(v / texel);
      float grain = bayer(cell);
      float z = texture2D(tDepth, v).r;
      vec3 col;
      if (z > .999) {
        // Violet dusk with a full moon over the sierra.
        float h = v.y;
        col = mix(vec3(.93, .36, .42), vec3(.42, .12, .43), smoothstep(.40, .60, h));
        col = mix(col, vec3(.13, .10, .30), smoothstep(.56, .82, h));
        col = mix(col, vec3(.05, .05, .13), smoothstep(.80, 1., h));
        float star = hash(cell);
        if (star > .9965 && h > .6) col = vec3(.8, .85, 1.) * (.55 + .45 * sin(time * 2. + star * 9000.));
        vec2 d = (cell - floor(moon / texel));
        float r = length(d), R = .175 * min(1. / texel.y, .9 / texel.x);
        if (r < R) {
          vec2 q = d / R;
          float mark = step(length(q - vec2(-.3, .25)), .22) + step(length(q - vec2(.32, -.1)), .3) + step(length(q - vec2(-.15, -.45)), .16);
          col = mix(vec3(1., .95, .72), vec3(.96, .78, .52), clamp(mark, 0., 1.));
          if (length(q - vec2(.12, .1)) > .92) col = vec3(.96, .7, .45);
        } else col += vec3(.35, .16, .18) * smoothstep(R * 1.9, R, r) * .7;
        // Mountains behind the town.
        float ridge = .455 + .05 * sin(v.x * 7. + 1.) + .028 * sin(v.x * 17.) + .012 * sin(v.x * 43.);
        if (h < ridge) col = mix(vec3(.23, .10, .32), vec3(.16, .08, .27), smoothstep(ridge, ridge - .1, h));
        col += grain * .1;
      } else {
        vec3 raw = texture2D(tColor, v).rgb;
        vec3 glowing = max(raw - 1., 0.);
        vec3 base = min(raw, 1.);
        vec3 p = spot(v);
        vec3 n = normalize(cross(spot(v + vec2(texel.x, 0.)) - p, spot(v + vec2(0., texel.y)) - p));
        vec3 lit = vec3(.115, .125, .33) * (.72 + .28 * n.y) + vec3(.10, .15, .30) * max(dot(n, normalize(vec3(-.5, .7, .55))), 0.);
        for (int i = 0; i < ${max}; i++) {
          if (lamp[i].w <= 0.) continue;
          vec3 d = lamp[i].xyz - p;
          float k = length(d) / lamp[i].w;
          if (k > 1.) continue;
          k = 1. - k * k;
          lit += glow[i] * k * k * (.45 + .55 * max(dot(n, normalize(d)), 0.));
        }
        col = base * lit * 1.55 + glowing;
        col = pow(clamp(col, 0., 1.), vec3(1. / 2.2));
        // One dark pixel behind each silhouette, one light pixel along its upper edge.
        float up = texture2D(tDepth, v + vec2(0., texel.y)).r, down = texture2D(tDepth, v - vec2(0., texel.y)).r;
        float left = texture2D(tDepth, v - vec2(texel.x, 0.)).r, right = texture2D(tDepth, v + vec2(texel.x, 0.)).r;
        float near = min(min(up, down), min(left, right));
        if ((z - near) * 219.9 > 1.1) col *= .5;
        else if ((up - z) * 219.9 > 1.6) col = min(col * 1.3 + .035, 1.);
        col += grain * .062;
      }
      col = clamp(col, 0.002, .998);
      gl_FragColor = vec4(texture(tInk, col).rgb, 1.);
    }`,
}

export class Rig {
  cityDirty = true
  testProfile = null
  get profile() {
    return this.testProfile ?? this.quality.current
  }
  extra = []
  lightLimit = max
  lens = [1, 1]
  constructor(world) {
    this.world = world
    this.quality = new AdaptiveQuality(world.light)
    this.pass = new T.ShaderMaterial({
      ...shader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tColor: { value: null },
        tDepth: { value: null },
        tInk: { value: inkCube() },
        texel: { value: new T.Vector2() },
        inverseView: { value: new T.Matrix4() },
        lamp: { value: Array.from({ length: max }, () => new T.Vector4()) },
        glow: { value: Array.from({ length: max }, () => new T.Vector3()) },
        time: { value: 0 },
        sky: { value: 0 },
        moon: { value: new T.Vector2(0.72, 0.74) },
      },
    })
    this.quad = new FullScreenQuad(this.pass)
  }
  resize() {
    this.block = 0
    this.fit()
  }
  // Size of one art pixel in CSS pixels, and everything that depends on it.
  fit(stop) {
    const { w, h, scale, renderer: r, canvas, overlay, ctx } = this.world
    // Whole pixels of the real screen. In the street, as many as it takes for people to come out at the
    // size they were drawn: 38 pixels for 1.86 metres.
    const dense = devicePixelRatio || 1,
      whole = (size) => Math.max(1, Math.round(size * dense)) / dense
    const block = stop
      ? (stop.block?.(w, h) ?? whole(Math.min(w, h * 1.7) / 640))
      : whole((scale / native) * (this.profile.coarse ? 1.6 : 1))
    if (block === this.block) return
    this.block = block
    this.cityDirty = true
    const cols = (this.cols = Math.ceil(w / block / 2) * 2),
      rows = (this.rows = Math.ceil(h / block / 2) * 2)
    this.lens = [cols * block, rows * block]
    r.setPixelRatio(1)
    r.setSize(cols, rows, false)
    this.target?.dispose()
    this.target = new T.WebGLRenderTarget(cols, rows, {
      type: T.HalfFloatType,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
      depthTexture: new T.DepthTexture(cols, rows, T.UnsignedIntType),
    })
    const u = this.pass.uniforms
    u.tColor.value = this.target.texture
    u.tDepth.value = this.target.depthTexture
    u.texel.value.set(1 / cols, 1 / rows)
    overlay.width = cols
    overlay.height = rows
    ctx.imageSmoothingEnabled = false
    for (const c of [canvas, overlay])
      Object.assign(c.style, {
        width: this.lens[0] + 'px',
        height: this.lens[1] + 'px',
        left: Math.floor(((w - this.lens[0]) / 2) * dense) / dense + 'px',
        top: Math.floor(((h - this.lens[1]) / 2) * dense) / dense + 'px',
      })
    this.world.lastX = null
    if (!stop) this.world.setLens()
  }
  // The camera moves by whole art pixels, so the city never shimmers under the sprites.
  snap(stop) {
    this.fit(stop)
    if (stop) return
    const { world, block } = this
    const step = block / world.scale
    const [u, v] = screenVector(world.x, world.z)
    ;[world.x, world.z] = worldVector(
      Math.round(u / step) * step,
      (Math.round((v * sin) / step) * step) / sin,
    )
  }
  // CSS pixels to art pixels.
  dot([x, y]) {
    const { w, h } = this.world
    return [
      Math.round(this.cols / 2 + (x - w / 2) / this.block),
      Math.round(this.rows / 2 + (y - h / 2) / this.block),
    ]
  }
  light(x, y, z, r, c, k = 1) {
    this.extra.push({ x, y, z, r, c, k })
    this.activeLights = null
  }
  begin(x = this.world.x, z = this.world.z, reach = 34) {
    this.extra.length = 0
    this.activeLights = null
    if (x === this.lampX && z === this.lampZ && reach === this.lampReach) return
    this.lampX = x
    this.lampZ = z
    this.lampReach = reach
    // Most lamps are outside the street on screen. Only sort the nearby ones.
    const near = []
    for (const l of lamps) {
      const d = (l.x - x) ** 2 + (l.z - z) ** 2
      if (d < reach * reach) near.push({ l, d })
    }
    this.nearby = near.sort((a, b) => a.d - b.d).map(({ l }) => l)
  }
  get lights() {
    // The street and every character share the same ordered set of lights.
    return (this.activeLights ??= this.extra.concat(this.nearby).slice(0, this.lightLimit))
  }
  render(time = 0) {
    const { renderer: r, scene, view } = this.world
    const u = this.pass.uniforms
    u.time.value = time
    // The target holds only the unlit buildings, road and depth. Lighting,
    // characters, particles and shadows are composited again every frame.
    if (this.cityDirty) {
      u.inverseView.value.multiplyMatrices(view.matrixWorld, view.projectionMatrixInverse)
      r.setRenderTarget(this.target)
      r.render(scene, view)
      this.cityDirty = false
    }
    this.develop(r, this.lights)
  }
  develop(r, list) {
    const u = this.pass.uniforms
    for (let i = 0; i < max; i++) {
      const l = list[i]
      if (!l) {
        u.lamp.value[i].w = 0
        continue
      }
      u.lamp.value[i].set(l.x, l.y, l.z, l.r)
      u.glow.value[i].set(l.c[0] * l.k, l.c[1] * l.k, l.c[2] * l.k)
    }
    r.setRenderTarget(null)
    this.quad.render(r)
  }
}
