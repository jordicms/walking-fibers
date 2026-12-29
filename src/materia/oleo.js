import * as T from 'three'
import { maqueta } from '../maqueta/look.js'
import { Matter, common, sheet, skin, vertex } from './rig.js'
import { vista } from './vista.js'
import { seeded } from '../paving.js'
import { portraits } from './portraits.js'

// Oil on canvas after Sorolla: white afternoon light, violet shadows and the bristles in sight.
const sky = `
  vec3 sky(vec2 p) {
    vec2 q = vec2((p.x - .5) * aspect, p.y);
    vec3 c = mix(vec3(1., .86, .63), vec3(.62, .80, .88), smoothstep(.50, .74, q.y));
    c = mix(c, vec3(.25, .52, .80), smoothstep(.70, 1.05, q.y));
    vec2 k = vec2(q.x * 1.5 + time * .012, q.y * 3.1);
    float cloud = smoothstep(.46, .66, fbm(k * 1.7 + 2.) + .12 * sin(q.x * 3. + 1.));
    float under = fbm(k * 1.7 + vec2(2., 2.35));
    c = mix(c, mix(vec3(.93, .70, .70), vec3(1., .97, .88), smoothstep(.35, .62, under)), cloud * .92);
    c += vec3(.30, .18, .02) * exp(-6. * length(q - vec2(.52, .70)));
    // Below the town, the sea.
    if (p.y < .4) {
      float wave = fbm(vec2(q.x * 5. + time * .05, q.y * 26. - time * .1));
      vec3 s = mix(vec3(.10, .34, .62), vec3(.22, .62, .72), smoothstep(.0, .36, p.y) * .7 + wave * .4);
      return mix(s, vec3(1., .96, .86), smoothstep(.62, .74, wave));
    }
    float ridge = .565 + .05 * sin(q.x * 2.6 + 1.) + .022 * sin(q.x * 7.) + .01 * noise(q * 30.);
    if (p.y < ridge) c = mix(vec3(.56, .56, .78), vec3(.42, .52, .72), smoothstep(ridge, ridge - .08, p.y));
    return c;
  }`
const grade = `
  vec3 grade(vec3 c) {
    float l = lum(c);
    c = mix(vec3(l), c, 1.28);
    c = mix(c * vec3(.80, .82, 1.30) + vec3(.03, .02, .09), c * vec3(1.05, 1.0, .90), smoothstep(.22, .68, l));
    return mix(c, vec3(1., .96, .84), smoothstep(.78, 1., l) * .4);
  }`

// Four brushes. Red is coverage, green and blue the slope of the paint along and across the stroke.
let brushes
function brushSheet() {
  if (brushes) return brushes
  const w = 128,
    h = 48,
    n = 4,
    random = seeded(77)
  const data = new Uint8Array(w * h * n * 4)
  for (let k = 0; k < n; k++) {
    const hair = Array.from({ length: h }, () => random()),
      start = Array.from({ length: h }, () => random()),
      end = Array.from({ length: h }, () => random())
    const near = (list, y, r) => {
      let sum = 0
      for (let i = -r; i <= r; i++) sum += list[Math.min(h - 1, Math.max(0, y + i))]
      return sum / (2 * r + 1)
    }
    const height = [],
      cover = []
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1),
          v = (y / (h - 1)) * 2 - 1
        const a = 0.03 + 0.12 * near(start, y, 2) + 0.07 * v * v,
          b = 0.99 - 0.3 * near(end, y, 1) ** 1.5 - 0.1 * v * v
        const side = Math.min(1, Math.max(0, (0.97 - Math.abs(v)) * 7))
        const ends = Math.min(1, Math.max(0, (u - a) * 22)) * Math.min(1, Math.max(0, (b - u) * 12))
        const dry = u > 0.55 && hair[y] < (u - 0.55) * 1.1 ? 0.25 : 1
        cover.push(side * ends * dry)
        // The paint piles up on the sides and at the end of the stroke.
        height.push(
          side *
            ends *
            (0.5 +
              0.5 * near(hair, y, 1) +
              0.45 * Math.abs(v) ** 3 +
              0.5 * Math.max(0, 1 - Math.abs(u - b + 0.05) * 14)),
        )
      }
    const at = (x, y) => height[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))]
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = ((k * h + y) * w + x) * 4
        data[i] = cover[y * w + x] * 255
        data[i + 1] = 128 + Math.max(-127, Math.min(127, (at(x + 1, y) - at(x - 1, y)) * 150))
        data[i + 2] = 128 + Math.max(-127, Math.min(127, (at(x, y + 1) - at(x, y - 1)) * 150))
        data[i + 3] = 255
      }
  }
  brushes = new T.DataTexture(data, w, h * n)
  brushes.minFilter = brushes.magFilter = T.LinearFilter
  brushes.needsUpdate = true
  return brushes
}

const stroke = {
  vertexShader: `
    attribute vec2 cell;
    uniform sampler2D tPlate;
    uniform vec2 grid;
    uniform float unit, layer;
    varying vec2 at;
    varying vec3 paint;
    varying vec2 dir;
    varying float thick;
    ${common}
    float tone(vec2 p) { vec4 c = texture2D(tPlate, p); return lum(c.rgb) + (1. - c.a) * .5; }
    void main() {
      // Each place in the world always gets the same instance, so the order of the strokes never changes.
      vec2 first = floor((origin - span * .5) / unit) - 2.;
      vec2 c = first + mod(cell - mod(first, grid), grid);
      vec4 h = hash4(c + layer * 71.3), k = hash4(c * 1.7 + layer * 13.1 + 5.);
      vec2 p = (c + .5 + (h.xy - .5) * .95) * unit;
      vec2 uv = screen(p);
      gl_Position = vec4(2., 2., 2., 1.);
      if (uv.x < -.05 || uv.x > 1.05 || uv.y < -.05 || uv.y > 1.05) return;
      uv = clamp(uv, .001, .999);
      vec4 C = texture2D(tPlate, uv);
      bool figure = C.a < .78;
      if (figure != (layer > 2.5)) return;
      vec2 e = unit * (layer > 1.5 ? .42 : .55) / span;
      vec2 g = vec2(tone(uv + vec2(e.x, 0.)) - tone(uv - vec2(e.x, 0.)), tone(uv + vec2(0., e.y)) - tone(uv - vec2(0., e.y)));
      float force = length(g);
      if (layer > .5 && layer < 1.5 && force < .035 && k.x > .42) return;
      if (layer > 1.5 && !figure && force < .11 && k.x > .07) return;
      if (figure && k.x > .62) return;
      // Along the edges. Where nothing happens, long curves as the wrist makes them.
      float a = noise(p * .11 + 3.) * 5. + noise(p * .5) * 1.1 - 1.4;
      vec2 d = vec2(cos(a), sin(a));
      if (force > .03) d = normalize(mix(d * sign(dot(d, vec2(-g.y, g.x)) + 1e-5), vec2(-g.y, g.x) / force, smoothstep(.03, .10, force)));
      d = normalize(d + (k.yz - .5) * .34);
      float tight = smoothstep(.06, .3, force);
      vec2 size = unit * vec2(mix(2.0, 1.15, tight) + h.z * .8, .60 + .2 * h.w) * (figure ? vec2(.52, .52) : vec2(1.));
      vec2 q = position.xy * size;
      vec2 spot = p + d * q.x + vec2(-d.y, d.x) * q.y;
      gl_Position = vec4((spot - origin) / span * 2., 0., 1.);
      // Broken colour: every stroke is mixed anew on the palette.
      vec3 mixed = C.rgb * (.90 + .20 * k.w) + (vec3(k.x, k.y, k.z) - .5) * (figure ? .03 : .085);
      if (!figure && k.y > .93) mixed = mix(mixed, lum(C.rgb) > .5 ? vec3(1., .93, .72) : vec3(.42, .38, .74), .35);
      paint = mixed;
      dir = d;
      thick = figure ? .35 : .55 + .5 * lum(C.rgb);
      at = vec2(position.x * .5 + .5, (position.y * .5 + .5) * .24 + .005 + .25 * floor(h.w * 3.999));
    }`,
  fragmentShader: `
    varying vec2 at;
    varying vec3 paint;
    varying vec2 dir;
    varying float thick;
    uniform sampler2D tBrush;
    void main() {
      vec4 b = texture2D(tBrush, at);
      if (b.r < .02) discard;
      vec2 slope = (b.gb - .502) * 2.;
      vec2 n = -(dir * slope.x + vec2(-dir.y, dir.x) * slope.y);
      float light = dot(n, normalize(vec2(-.62, .78))) * thick;
      vec3 c = paint * (1. + light * .62) + max(light - .16, 0.) * .34;
      gl_FragColor = vec4(c, b.r * .97);
    }`,
}
// The plate as it is: whole, only the figures (.9) or only the danger lines (.4).
const plain = (rig, only) =>
  new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: `varying vec2 v; uniform sampler2D tPlate;
      void main() { vec4 c = texture2D(tPlate, v); gl_FragColor = vec4(c.rgb, ${only ? `1. - smoothstep(${(only - 0.34).toFixed(2)}, ${only.toFixed(2)}, c.a)` : '1.'}); }`,
    uniforms: rig.shared,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
// From the widest brush to the finest, in metres and in the fewest pixels each may take.
const layers = [
  { metres: 0.62, pixels: 11 },
  { metres: 0.32, pixels: 6 },
  { metres: 0.16, pixels: 3.4 },
  // The last coat is for the figures alone, over the finished street.
  { metres: 0.16, pixels: 3.4 },
]
function easel(rig) {
  const scene = new T.Scene(),
    camera = new T.Camera(),
    square = new T.PlaneGeometry(2, 2)
  const add = (geo, mat) => {
    const m = new T.Mesh(geo, mat)
    m.frustumCulled = false
    m.renderOrder = scene.children.length
    scene.add(m)
    return m
  }
  add(square, plain(rig, 0))
  const coats = layers.map((_, i) => {
    if (i === 3) add(square, plain(rig, 0.9))
    return add(
      new T.InstancedBufferGeometry(),
      new T.ShaderMaterial({
        ...stroke,
        uniforms: {
          ...rig.shared,
          tBrush: { value: brushSheet() },
          grid: { value: new T.Vector2() },
          unit: { value: 1 },
          layer: { value: i },
        },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    )
  })
  add(square, plain(rig, 0.42))
  function fill(mesh, cols, rows) {
    mesh.geometry.dispose()
    const geo = (mesh.geometry = new T.InstancedBufferGeometry())
    geo.index = square.index
    geo.setAttribute('position', square.attributes.position)
    const cells = new Float32Array(cols * rows * 2),
      random = seeded(cols * 31 + rows)
    const order = Uint32Array.from({ length: cols * rows }, (_, i) => i)
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    order.forEach((n, i) => cells.set([n % cols, Math.floor(n / cols)], i * 2))
    geo.setAttribute('cell', new T.InstancedBufferAttribute(cells, 2))
    geo.instanceCount = order.length
    mesh.material.uniforms.grid.value.set(cols, rows)
  }
  return {
    render(r, density) {
      const { x, y } = rig.shared.span.value
      layers.forEach(({ metres, pixels }, i) => {
        const u = coats[i].material.uniforms,
          unit = Math.max(metres, pixels / density) * (rig.level > 1 ? 1.75 : 1)
        u.unit.value = unit
        // The grid changes in steps of 24, and only shrinks when it has far too many strokes.
        const need = (v) => Math.ceil((v / unit + 5) / 24) * 24
        const cols = need(x),
          rows = need(y),
          grid = u.grid.value
        if (cols > grid.x || rows > grid.y || cols * rows < grid.x * grid.y * 0.6) fill(coats[i], cols, rows)
      })
      const clear = r.autoClear
      r.autoClear = false
      r.render(scene, camera)
      r.autoClear = clear
    },
    dispose() {
      for (const m of scene.children) {
        m.geometry.dispose()
        m.material.dispose()
      }
    },
  }
}

const swap = {
  '#f0a462': '#f6d3a0',
  '#ef8064': '#eda98c',
  '#80b9b1': '#b5d3d6',
}
const plastic = skin({ specular: '#1c1a18', shininess: 12 })
export const oleo = {
  ...maqueta,
  id: 'oleo',
  name: 'Óleo',
  type: {
    title: '"Kaushan Script"',
    text: '"Alegreya Sans"',
    edge: '#2b3f73',
    ink: '#2b3a5e',
    paper: '#fdf6e6',
  },
  tint: (c) => maqueta.tint(swap[c] ?? c),
  rig: (world) =>
    new Matter(world, {
      sky,
      grade,
      light: {
        skin: plastic,
        sky: '#a9bdff',
        bounce: '#d8a27c',
        fill: 1.35,
        sun: '#ffe2ae',
        power: 3.1,
        from: [-0.8, 0.86, 0.5],
      },
      finish: easel,
    }),
  sheet,
  drawMenu: vista,
  booth: () => portraits('oleo'),
  sprite: (kind) => oleo.album.sprites[kind],
  map: {
    ...maqueta.map,
    ink: '#2b3a5e',
    yellow: '#f0b429',
    pink: '#c9462f',
    ground: '#efe1c4',
    road: '#fffaf0',
    block: '#d99a72',
    edge: '#9a6a5a',
    church: '#3f6fb5',
    font: '"Kaushan Script"',
    label: '700 16px "Alegreya Sans"',
  },
  balloon: { fill: '#fdf6e6', stroke: null },
}
