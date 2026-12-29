import * as T from 'three'
import { pixel } from './look.js'
import { Rig, shader } from './rig.js'
import { lamps } from './lights.js'
import * as scene from './scene.js'

// Two more consoles on the same drawings. The city is lit by each look and the figures join the picture
// before the last step, so that they also cast their glow.
const common = shader.fragmentShader.slice(0, shader.fragmentShader.indexOf('void main()'))
const helpers = `
  uniform vec3 hero;
  float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  vec3 slope(vec3 p, vec2 q) { return normalize(cross(spot(q + vec2(texel.x, 0.)) - p, spot(q + vec2(0., texel.y)) - p) + 1e-6); }
  float cross2(vec2 a, vec2 b) { vec2 d = abs(floor(a) - floor(b)); return step(.5, d.x + d.y); }`
const finishing = (body) => `
  varying vec2 v; uniform sampler2D tCity, tOver; uniform vec2 texel; uniform float time;
  float bayer(vec2 p) { ivec2 q = ivec2(mod(p, 4.)); int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(m[q.x + q.y * 4]) + .5) / 16. - .5; }
  vec3 look(vec2 p) { vec4 o = texture2D(tOver, p); vec3 c = texture2D(tCity, p).rgb; return mix(c, o.rgb, step(.02, o.a) * max(o.a, .5)); }
  vec3 shine(vec2 p) { vec3 c = look(p); float m = max(c.r, max(c.g, c.b)), s = m - min(c.r, min(c.g, c.b)); return c * smoothstep(.55, .95, m) * (.35 + .65 * smoothstep(.2, .7, s)); }
  vec3 halo(float r) { vec3 g = vec3(0.); for (int i = 0; i < 20; i++) { float a = float(i) * 2.39996, d = sqrt((float(i) + .5) / 20.) * r; g += shine(v + vec2(cos(a), sin(a)) * d * texel) * (1.3 - d / r); } return g / 13.; }
  void main() { vec2 cell = floor(v / texel); vec3 c = look(v); ${body} gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`

class Screen extends Rig {
  constructor(world, { city, last, lamp }) {
    super(world)
    this.lamp = lamp
    this.pass.fragmentShader = common + helpers + city
    this.pass.uniforms.hero = { value: new T.Vector3() }
    this.last = new T.ShaderMaterial({
      vertexShader: shader.vertexShader,
      fragmentShader: finishing(last),
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tCity: { value: null },
        tOver: { value: null },
        texel: this.pass.uniforms.texel,
        time: this.pass.uniforms.time,
      },
    })
  }
  fit(stop) {
    const before = this.block
    super.fit(stop)
    if (before === this.block) return
    this.city?.dispose()
    this.over?.dispose()
    const near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter }
    this.city = new T.WebGLRenderTarget(this.cols, this.rows, { ...near, depthBuffer: false })
    this.over = Object.assign(new T.CanvasTexture(this.world.overlay), { ...near, generateMipmaps: false })
    this.last.uniforms.tCity.value = this.city.texture
    this.last.uniforms.tOver.value = this.over
  }
  begin(...args) {
    super.begin(...args)
    this.nearby = this.nearby.map((l) => ({ ...l, ...this.lamp(l) }))
  }
  develop(r) {
    const { x, z, stop } = this.world
    this.pass.uniforms.hero.value.set(x, stop ? -1 : 0, z)
    this.quad.material = this.pass
    r.setRenderTarget(this.city)
    this.quad.render(r)
    r.setRenderTarget(null)
    // The figures are drawn right after the city. Wait for them, still inside this frame.
    if (this.waiting) return
    this.waiting = true
    queueMicrotask(() => {
      this.waiting = false
      if (this.gone) return
      this.over.needsUpdate = true
      this.quad.material = this.last
      r.setRenderTarget(null)
      this.quad.render(r)
    })
  }
  dispose() {
    this.gone = true
    this.city?.dispose()
    this.over?.dispose()
    this.last.dispose()
    super.dispose()
  }
}

const hex = (c) => '#' + c.getHexString()
const colour = new T.Color(),
  hsl = {}
// Which family a colour of the comic belongs to.
function family(c) {
  colour.set(c.slice(0, 7)).getHSL(hsl)
  const { h, s, l } = hsl,
    kind =
      l < 0.24
        ? 'dark'
        : h > 0.21 && h < 0.44 && s > 0.12
          ? 'leaf'
          : h >= 0.44 && h < 0.78 && s > 0.12
            ? 'cold'
            : s > 0.42 && l < 0.6
              ? 'roof'
              : 'wall'
  return { kind, l, s, h }
}
const memo = (make) => {
  const seen = new Map()
  return (c) => {
    if (!seen.has(c)) seen.set(c, make(c))
    return seen.get(c)
  }
}
const mix = (a, b, k) => hex(new T.Color(a).lerp(new T.Color(b), Math.min(1, Math.max(0, k))))
const glass = new Set(['#356071', '#65a8a4', '#7ebeba'])

// ---- Ruins: flat areas of magenta and turquoise, coral trees and glyphs that light up underfoot.
const ramp = {
  dark: ['#120b2b', '#33205c'],
  leaf: ['#b3125f', '#ff9fbe'],
  cold: ['#0c4560', '#54f0e2'],
  roof: ['#3d1a6e', '#d63a8a'],
  wall: ['#5b2f8a', '#ffc4b4'],
}
const ruin = memo((c) => {
  const { kind, l } = family(c),
    [a, b] = ramp[kind]
  return mix(
    a,
    b,
    kind === 'wall' ? Math.max(0, (l - 0.3) / 0.6) ** 1.4 : kind === 'dark' ? l * 4 : (l - 0.2) / 0.55,
  )
})
const floorRuin = memo((c) => {
  const { l, kind } = family(c)
  return mix('#0b2036', kind === 'leaf' ? '#d63a8a' : '#4fb3b0', l ** 1.7) + c.slice(7)
})
const driftInk = {
  '#fdcf6b': '#3ff5e0',
  '#f5a34a': '#1fa9c4',
  '#fff0a8': '#dcfff8',
  '#e27540': '#d8357f',
  '#c14e3b': '#a01f6a',
  '#5fe0c6': '#ff7fc4',
  '#1fa5a5': '#d63a9a',
  '#146a82': '#7a1f78',
  '#ec5a8f': '#ff3f9a',
  '#6b2439': '#4a1450',
  '#96343b': '#8a1a5c',
  '#ad7a5c': '#8a4a78',
  '#e8a070': '#e89a9a',
  '#ffc896': '#ffd9c8',
  '#26694a': '#17506a',
  '#479450': '#2f9a9a',
  '#86bf5a': '#8fe8c8',
  '#17463f': '#123a58',
  '#cfe57f': '#e0fff0',
}
const drifter = {
  city: `
    void main() {
      vec2 cell = floor(v / texel); float grain = bayer(cell), z = texture2D(tDepth, v).r; vec3 col;
      if (z > .999) {
        float h = v.y + grain * .035;
        float k = floor(h * 16.) / 16.;
        col = mix(vec3(1., .62, .60), vec3(.86, .16, .52), smoothstep(.45, .66, k)); col = mix(col, vec3(.24, .08, .42), smoothstep(.62, .92, k)); col = mix(col, vec3(.05, .07, .22), smoothstep(.88, 1.05, k));
        vec2 d = (cell - floor(moon / texel)) * texel * vec2(texel.y / texel.x, 1.);
        float r = length(d);
        if (r < .15) col = v.y < moon.y - .02 && mod(cell.y, 5.) < 1.5 ? col : vec3(.86, 1., .97);
        else if (r < .185 && r > .175) col = vec3(.40, .96, .92);
        if (hash(cell) > .997 && v.y > .7) col = vec3(.8, 1., 1.);
        // Something huge asleep behind the hills.
        vec2 g = (v - vec2(.60, .50)) * vec2(texel.y / texel.x, 1.);
        float giant = step(length(g * vec2(1., .82) - vec2(0., .10)), .15) + step(abs(g.x + .02) , .26 - .5 * max(g.y, -.2)) * step(g.y, .10);
        if (giant > 0. && v.y < .8) { col = mix(vec3(.45, .12, .50), vec3(.62, .16, .52), step(.0, g.x + g.y * .3)); if (length(vec2(abs(g.x) - .055, g.y - .13)) < .018) col = vec3(.5, 1., .95); }
        float ridge = .455 + .06 * abs(fract(v.x * 3.1) - .5) + .05 * abs(fract(v.x * 7.3 + .3) - .5);
        if (v.y < ridge) col = mix(vec3(.10, .34, .46), vec3(.07, .12, .30), smoothstep(ridge, ridge - .10, v.y + grain * .02));
      } else {
        vec3 raw = texture2D(tColor, v).rgb, base = min(raw, 1.), p = spot(v), n = slope(p, v);
        vec3 glowing = max(raw - 1., 0.);
        bool low = p.y < .35 && n.y > .7;
        float face = n.y > .6 ? 1. : dot(n, normalize(vec3(-.75, .0, .55))) > .25 ? .80 : .50;
        col = pow(base, vec3(1. / 2.2));
        if (low) {
          vec2 q = p.xz * mat2(.95, .31, -.31, .95), e = spot(v + texel).xz * mat2(.95, .31, -.31, .95);
          float big = hash(floor(q / 2.6) + 3.), s = hash(floor(q / 1.3));
          col *= .80 + .26 * floor(big * 3.) / 2.; if (s > .86) col *= 1.16;
          float seam = cross2(q / 2.6, e / 2.6);
          col = mix(col, col * vec3(.45, .50, .72), seam);
          // Old circuits: they wake up near whoever is playing.
          vec2 f = abs(fract(q / 2.6) - .5) * 2.6, f2 = abs(fract(e / 2.6) - .5) * 2.6;
          float box = step(.80, big) * cross2(vec2(max(f.x, f.y) / .75), vec2(max(f2.x, f2.y) / .75)) + step(.90, big) * step(max(f.x, f.y), .30);
          float near = hero.y > -.5 ? smoothstep(12., 3., length(p.xz - hero.xz)) : .4;
          col = mix(col, vec3(.25, .98, .90), clamp(box, 0., 1.) * (.22 + .78 * near));
          float moss = step(.73, soft(q * .8) + grain * .12); col = mix(col, vec3(.70, .13, .45), moss * .55);
        } else {
          col *= mix(vec3(1.), vec3(.62, .52, 1.), 1. - face) * (.55 + .5 * face);
          // Walls sink into turquoise mist and catch the sunset on top.
          float up = clamp((p.y + grain * 1.2) / 9., 0., 1.); up = floor(up * 6.) / 6.;
          col = mix(mix(col, vec3(.06, .30, .42), .50), col * vec3(1.10, 1.02, 1.04) + vec3(.05, .0, .02), up);
        }
        vec3 lit = vec3(0.);
        for (int i = 0; i < ${26}; i++) { if (lamp[i].w <= 0.) continue; vec3 d = lamp[i].xyz - p; float k = length(d) / lamp[i].w; if (k > 1.) continue; k = 1. - k * k; lit += glow[i] * floor((k * k + grain * .10) * 5.) / 5.; }
        col += (col * .8 + .06) * lit * .75;
        if (hero.y > -.5) { float r = length((p.xz - hero.xz) * vec2(1., 1.)); col = mix(col, vec3(.13, .07, .32), smoothstep(13., 30., r + grain * 5.) * .55); }
        float up1 = texture2D(tDepth, v + vec2(0., texel.y)).r, down = texture2D(tDepth, v - vec2(0., texel.y)).r;
        float left = texture2D(tDepth, v - vec2(texel.x, 0.)).r, right = texture2D(tDepth, v + vec2(texel.x, 0.)).r;
        if ((z - min(min(up1, down), min(left, right))) * 219.9 > 1.1) col *= vec3(.50, .45, .72);
        else if ((up1 - z) * 219.9 > 1.6) col = min(col * 1.25 + vec3(.13, .05, .09), 1.);
        col += glowing * .5;
      }
      gl_FragColor = vec4(floor(clamp(col, 0., 1.) * 22. + .5 + grain * .5) / 22., 1.);
    }`,
  last: `c += halo(7.) * .55; c = mix(c, c * mix(vec3(.88, .96, 1.12), vec3(1.10, .96, 1.02), v.y), .7);`,
  lamp: (l) => ({ c: Math.abs(Math.round(l.x)) % 3 ? [0.2, 0.95, 0.9] : [1, 0.25, 0.62], k: l.k * 0.7 }),
}
const common2 = { ...pixel, base: 'pixel', flat: true, drawMenu: scene.drawMenu }
export const deriva = {
  ...common2,
  id: 'deriva',
  bunting: 3,
  name: 'Deriva',
  sky: '#2a1446',
  cape: ['#8a1a5c', '#e0307c', '#ff86b4'],
  ink: (c) => driftInk[c],
  tint(c, shade, lit) {
    if (c === '#fff19c') return [1.6, 2.6, 2.5]
    if (glass.has(c))
      return new T.Color(lit ? '#7dfff0' : '#1b2a5e').toArray().map((v) => v * (lit ? 1.35 : 1))
    return new T.Color(ruin(c)).toArray()
  },
  // The church comes with its own colours.
  church(c) {
    const [low, high, sea, foam] = ['#8f2478', '#ffbcae', '#0d4a78', '#4fe6e0'].map((h) => new T.Color(h)),
      out = new T.Color()
    for (let i = 0; i < c.count; i++) {
      const [r, g, b] = [c.getX(i), c.getY(i), c.getZ(i)],
        l = Math.min(1, Math.sqrt(r * 0.3 + g * 0.6 + b * 0.1) * 1.25)
      out.copy(b > r ? sea : low).lerp(b > r ? foam : high, l * l)
      c.setXYZ(i, out.r, out.g, out.b)
    }
  },
  paint: (c) => (pixel.paint(c) === '#0000' ? '#0000' : floorRuin(pixel.paint(c))),
  rig: (world) => new Screen(world, drifter),
  booth: scene.booth,
  sprite: (kind) => deriva.album.sprites[kind],
  map: {
    ink: '#120b2b',
    yellow: '#3ff5e0',
    mint: '#ff7fc4',
    pink: '#ff3f7a',
    milk: '#f0fffb',
    ground: '#123a52',
    road: '#4fb3b0',
    church: '#ffc4b4',
    civic: '#8a4ac0',
    shop: '#ff3f9a',
    block: '#5b2f8a',
    edge: '#120b2b',
    font: 'Silkscreen',
    label: '20px "Jersey 10"',
  },
}

// ---- Neon: everything is black except the tubes that draw it.
const tubes = {
  hero: '#ffffff',
  fiber: '#ff2fa8',
  roto: '#3dff5e',
  corb: '#ff9a1a',
  tren: '#2fa8ff',
  boss: '#ff2a2a',
  robe: '#c44dff',
}
const electric = memo((c) => {
  colour.set(c).getHSL(hsl)
  if (hsl.l < 0.27) return '#07060f'
  if (hsl.l > 0.86) return '#ffffff'
  colour.setHSL(hsl.h, Math.min(1, hsl.s * 1.7 + 0.12), Math.min(0.68, Math.max(0.3, hsl.l * 0.98)))
  return hex(colour)
})
const tubeLight = {
  city: `
    vec3 tube(float h) { return h < .28 ? vec3(.0, .92, 1.) : h < .54 ? vec3(1., .12, .66) : h < .72 ? vec3(.56, .28, 1.) : h < .87 ? vec3(1., .55, .05) : vec3(.12, 1., .45); }
    void main() {
      vec2 cell = floor(v / texel); float grain = bayer(cell), z = texture2D(tDepth, v).r; vec3 col = vec3(.012, .010, .035);
      if (z > .999) {
        vec2 d = (cell - floor(moon / texel)) * texel * vec2(texel.y / texel.x, 1.); float r = length(d);
        if (r < .17) { float gap = step(fract((d.y + .17) * 26.), .22 + .9 * smoothstep(.06, -.17, d.y)); col = mix(mix(vec3(1., .16, .62), vec3(1., .86, .20), smoothstep(-.15, .15, d.y + grain * .03)), col, gap * step(d.y, .05)); }
        float star = hash(cell); if (star > .9955 && v.y > .5) col = tube(hash(cell + 3.)) * (.5 + .5 * sin(time * 2. + star * 9000.));
        float a = .47 + .10 * abs(fract(v.x * 2.3) - .5) + .05 * abs(fract(v.x * 6.1 + .2) - .5);
        if (v.y < a) { col = vec3(.012, .010, .035); if (v.y > a - texel.y * 1.6) col = vec3(.56, .28, 1.); }
      } else {
        vec3 raw = texture2D(tColor, v).rgb, base = min(raw, 1.), p = spot(v), n = slope(p, v);
        vec2 dx = vec2(texel.x, 0.), dy = vec2(0., texel.y);
        bool low = p.y < .35 && n.y > .7;
        bool leaf = base.g > base.r * 1.18 && base.g > base.b * 1.18;
        float house = hash(floor(p.xz / 15.) + 2.);
        vec3 t = leaf ? vec3(.12, 1., .45) : tube(house);
        if (low) {
          vec2 q = p.xz * mat2(.95, .31, -.31, .95), e = spot(v + texel).xz * mat2(.95, .31, -.31, .95);
          col = vec3(.020, .018, .060) + .03 * vec3(.3, .4, 1.) * step(.5, hash(floor(q / 3.)));
          col = mix(col, vec3(.10, .13, .40), cross2(q / 3., e / 3.));
          // The edges of kerbs, road markings and coloured paving.
          float a = lum(base), b = max(abs(a - lum(min(texture2D(tColor, v + dx).rgb, 1.))), abs(a - lum(min(texture2D(tColor, v + dy).rgb, 1.))));
          col = mix(col, vec3(.22, .20, .75), step(.055, b) * .75);
        } else {
          float face = n.y > .6 ? .55 : n.x < 0. ? 1. : .25;
          col = t * .055 * face + col;
          if (n.y > .6 && !leaf && mod(cell.x + cell.y, 6.) < 1.) col += t * .10;
          if (leaf) col += t * .16 * step(.1, grain + n.y * .4);
        }
        // Tubes along every silhouette and every corner.
        float zl = texture2D(tDepth, v - dx).r, zr = texture2D(tDepth, v + dx).r, zu = texture2D(tDepth, v + dy).r, zd = texture2D(tDepth, v - dy).r;
        float rim = step(1.1, (max(max(zl, zr), max(zu, zd)) - z) * 219.9);
        vec3 nr = slope(spot(v + dx), v + dx), nu = slope(spot(v + dy), v + dy);
        float crease = step(.32, max(1. - dot(n, nr), 1. - dot(n, nu))) * (low ? 0. : 1.) * step(.10, p.y);
        col = mix(col, t * .55, crease * (leaf ? .30 : .62));
        if (!low) col = mix(col, t * 1.0, rim);
        vec3 lit = vec3(0.);
        for (int i = 0; i < ${26}; i++) { if (lamp[i].w <= 0.) continue; vec3 d = lamp[i].xyz - p; float k = length(d) / lamp[i].w; if (k > 1.) continue; k = 1. - k * k; lit += glow[i] * floor((k * k + grain * .22) * 5.) / 5.; }
        col += (col * 1.6 + .035) * lit;
        if (max(raw.r, max(raw.g, raw.b)) > 1.05) { vec3 w = raw / max(raw.r, max(raw.g, raw.b)); col = w; }
      }
      gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
    }`,
  last: `vec3 g = halo(7.) * .75 + halo(2.5) * .4; c += floor(g * 14. + bayer(cell) * .9 + .5) / 14.; c *= 1.02 - .10 * mod(cell.y, 2.);`,
  lamp: (l) => ({
    c: [
      [0, 0.8, 1],
      [1, 0.12, 0.62],
      [0.5, 0.25, 1],
    ][Math.abs(Math.round(l.x + l.z)) % 3],
    k: l.k * 0.9,
  }),
}
export const neon = {
  ...common2,
  id: 'neon',
  bunting: 3,
  name: 'Neón',
  sky: '#030309',
  ink: electric,
  edge: (kind) => tubes[kind] ?? (/guest|kid/.test(kind) ? '#8f7bff' : '#19f0ff'),
  tint(c, shade, lit) {
    if (c === '#fff19c') return [2, 2, 1.4]
    if (glass.has(c))
      return lit
        ? [
            [1.4, 1, 0.3],
            [0.2, 1.3, 1.5],
          ][c === '#356071' ? 0 : 1]
        : [0.01, 0.01, 0.03]
    return new T.Color(c.slice(0, 7)).toArray()
  },
  sheet(options, kind) {
    const m = pixel.sheet(options, kind)
    if (kind === 'sign') m.color.setScalar(2.2)
    return m
  },
  rig: (world) => new Screen(world, tubeLight),
  booth: scene.booth,
  sprite: (kind) => neon.album.sprites[kind],
  map: {
    ink: '#05050d',
    yellow: '#fff33d',
    mint: '#19f0ff',
    pink: '#ff2fa8',
    milk: '#ffffff',
    ground: '#0a0a1c',
    road: '#2a2a78',
    church: '#ff9a1a',
    civic: '#8f4dff',
    shop: '#ff2fa8',
    block: '#07070f',
    edge: '#19a0c4',
    font: '"Press Start 2P"',
    label: '20px "Jersey 10"',
  },
}
