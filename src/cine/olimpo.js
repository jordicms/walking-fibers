import city from '../../data/casco.json' with { type: 'json' }
import { maqueta } from '../maqueta/look.js'
import { vista } from '../materia/vista.js'
import { Motor, sheet, smooth, solid, studio, tree } from './motor.js'
import { dressing, flame, posts, prop, tone, wallLights } from './atrezo.js'
import { inks } from './piezas.js'

// The way out of the underworld goes through the old town: brush ink, crimson shadows, jade and gold.
const light = `
  float band(float x, float w) { float k = x * 3.; return (floor(k) + smoothstep(.5 - w, .5 + w, fract(k))) / 3.; }
  float lampCurve(float nl) { return smoothstep(.02, .14, nl) * .8 + .2; }
  vec3 sky(vec2 p) {
    vec3 c = mix(vec3(.95, .26, .10), vec3(.16, .02, .12), smoothstep(.50, .95, p.y));
    vec2 q = p - vec2(.44, .77); float r = length(q), a = atan(q.y, q.x);
    c = mix(c, vec3(1.15, .60, .12), (1. - smoothstep(.0, .55, r)) * .7 * step(.0, sin(a * 11. + time * .15)));
    c = mix(c, vec3(1.7, 1.2, .42), 1. - smoothstep(.150, .156, r)); c = mix(c, vec3(.75, .10, .10), 1. - smoothstep(.118, .124, r));
    c = mix(c, vec3(1.7, 1.2, .42), 1. - smoothstep(.100, .104, r));
    float smoke = noise(vec2(p.x * 3.2 + time * .03, p.y * 8.)) + .5 * noise(vec2(p.x * 8., p.y * 19.));
    c = mix(c, vec3(.12, .015, .10), smoothstep(.86, .90, smoke) * step(.156, r));
    float b = .60 + .09 * abs(fract(p.x * 1.7) - .5) + .04 * abs(fract(p.x * 5.3 + .2) - .5);
    if (p.y < b) c = p.y > b - .007 ? vec3(.95, .35, .12) : mix(vec3(.02, .16, .15), vec3(.09, .015, .09), smoothstep(.48, b, p.y));
    return c;
  }
  void surface(inout S s) {
    float fine = smoothstep(9., 20., metre), l = lum(s.tint);
    if (person(s) || s.shine > .3) return;
    float sat = max(s.tint.r, max(s.tint.g, s.tint.b)) - min(s.tint.r, min(s.tint.g, s.tint.b));
    if (ground(s)) {
      vec2 q = s.p.xz * mat2(.95, .31, -.31, .95);
      vec3 c = courses(q, vec2(2., 2.));
      s.tint = mix(vec3(.03, .27, .23), vec3(.12, .47, .36), l) * (.74 + .42 * step(.45, c.y));
      if (sat > .32) s.tint = mix(s.tint, vec3(.215, .04, .125) * (.8 + .4 * step(.45, c.y)), .85);
      // Gold line inlaid in some slabs, joints as dark strokes.
      vec2 f = abs(fract(q / 2.) - .5) * 2.;
      float inlay = step(.80, c.z) * smoothstep(.03, .0, abs(c.x - .26)) * fine;
      s.tint = mix(s.tint, vec3(.95, .62, .16), inlay * .8);
      s.tint *= mix(1., mix(.16, 1., smoothstep(.02, .06, c.x + .03 * noise(q * 4.))), fine);
      float crack = smoothstep(.02, .0, abs(noise(q * 1.7) - .5)) * step(.6, noise(q * .4 + 9.));
      s.tint *= 1. - .6 * crack * fine;
    } else if (leaf(s)) s.tint = mix(vec3(.02, .20, .20), vec3(.10, .62, .40), lum(s.tint) * 1.3);
    else if (church(s) && s.tint.b > s.tint.r) s.tint = mix(vec3(.10, .08, .38), vec3(.16, .34, .80), l * 2.) * (mod(s.p.y, 1.1) < .09 ? .5 : 1.);
    else if (city(s)) {
      if (flatTop(s) && s.p.y > 2.2) {
        vec2 q = s.p.xz * mat2(.95, -.31, .31, .95); float row = floor(q.y / .8), u = fract(q.x / .7 + .5 * mod(row, 2.));
        s.tint = mix(vec3(.30, .035, .09), vec3(.62, .10, .09), .35 + .5 * l);
        s.tint *= mix(1., mix(.45, 1., smoothstep(.08, .2, fract(q.y / .8) + .35 * pow(abs(u - .5) * 2., 2.))), fine);
      } else if (abs(s.n.y) < .5) {
        vec2 q = wall(s); vec3 c = courses(q, vec2(1.6, .8));
        vec3 own = pow(s.tint, vec3(1.25));
        s.tint = mix(mix(vec3(.13, .10, .27), vec3(.72, .56, .50), smoothstep(.05, .85, l)), own, .42) * (.80 + .25 * step(.5, c.y));
        s.tint *= mix(1., mix(.42, 1., smoothstep(.0, .035, c.x)), fine * step(.75, c.z));
        float k = mod(s.p.y - 2.9, 3.1);
        if (s.p.y > 2.8 && k < .20) s.tint = vec3(.88, .52, .13) * (abs(k - .1) < .05 && fract(q.x * 1.6) > .5 ? .35 : 1.);
      } else s.tint = pow(s.tint, vec3(1.2));
    } else s.tint = pow(s.tint, vec3(1.15));
  }
  vec3 shade(S s) {
    float k = smoothstep(.22, .27, s.sun) * .72 + smoothstep(.62, .67, s.sun) * .28;
    vec3 c = mix(vec3(.30, .17, .50), vec3(1.30, 1.10, .92), k);
    if (person(s)) {
      c = mix(vec3(.62, .40, .78), vec3(1.55, 1.36, 1.18), k);
      c += vec3(1.6, .75, .25) * smoothstep(.62, .70, 1. - max(dot(s.n, eye), 0.)) * step(.0, dot(s.n, vec3(.6, .3, -.5)));
    }
    if (hero.y > -.5) { float r = length(s.p.xz - hero.xz); c += vec3(.55, .32, .16) * smoothstep(9., 2., r) * .55; }
    return c;
  }
  vec3 air(vec3 c, S s, vec3 haze) { return c + haze * .10; }`
const finish = `
  ${inks}
  vec3 finish(vec3 c) {
    float m = clamp(metre / 26., .55, 1.6), grain = noise(v / texel * .06);
    float body = texture2D(tData, v).b;
    vec2 e = contour(v, (body > .8 ? 1.5 : 2.1) * m * (.55 + .9 * grain), 1.25 * m);
    c = screen(film(c * 1.02));
    // Few steps of value, with the edge of each one torn like a dry brush.
    float l = lum(c), n = 7., q = (floor(l * n + .5 * (noise(v / texel * .22) - .5)) + .5) / n;
    c *= mix(1., q / max(l, .02), .42);
    l = lum(c); c = mix(vec3(l), c, 1.42);
    c = mix(c + vec3(.055, .0, .05) * (1. - l), c * vec3(1.05, 1., .93), l);
    float shine = smoothstep(.7, 1.1, lum(texture2D(tLight, v).rgb));
    c = mix(c, vec3(.055, .02, .075), max(e.x, e.y * .82) * (1. - .7 * shine) * step(far(v), range * .995));
    float r = length((v - .5) * vec2(1., 1.05));
    return mix(c, vec3(.10, .01, .07), smoothstep(.40, .95, r + .05 * noise(v * 9.)) * .85);
  }`
const fire = tone('#ff8a2a'),
  jade = tone('#2dffa0')
const theme = {
  genre: 'myth',
  eyes: '#ffd23a',
  sun: [-0.62, 1, 0.42],
  soft: 1,
  aura: 1.8,
  threshold: 1.05,
  bloom: 0.42,
  size: 1.66,
  light,
  finish,
  flicker: (l, t) => 0.88 + 0.12 * Math.sin(t * 8 + l.i * 3),
  lamps: [
    ...posts.map(({ x, z }, i) => ({ x, y: 2.9, z, r: 7.5, c: i % 3 ? fire : jade, k: 1.5 })),
    ...city.plaza.lamps.map(([x, z]) => ({ x, y: 4.1, z, r: 8, c: fire, k: 1.4 })),
    ...wallLights((s) =>
      s.q < 0.2 ? { x: s.x + s.nx * 0.8, y: 2.6, z: s.z + s.nz * 0.8, r: 6, c: jade, k: 1.3 } : null,
    ),
  ],
}
export const olimpo = {
  ...maqueta,
  id: 'olimpo',
  name: 'Inframundo',
  type: {
    title: '"Caesar Dressing"',
    digits: '"Alegreya Sans"',
    text: '"Alegreya Sans"',
    edge: '#2a0618',
    ink: '#ffe9b8',
    paper: '#3a0a1c',
  },
  tilt: 0.84,
  sky: '#5a0f1c',
  solid,
  smooth,
  tree,
  signals: ['#ff2d3f', '#ffc53a', '#3affb0'],
  tint: (c, shade, lit) =>
    c === '#fff19c'
      ? [5, 2.6, 0.8]
      : lit && ['#356071', '#65a8a4', '#7ebeba'].includes(c)
        ? [2.1, 1.15, 0.3]
        : c === '#356071'
          ? tone('#1f1838')
          : maqueta.tint(c),
  sheet: sheet({ sign: 1.2 }),
  fan: 0.4,
  bunting: 3,
  rig: (world) => new Motor(world, theme),
  furniture: () =>
    dressing({
      often: 0.6,
      list: [
        ['vase', 4, 0.6, { '*': '#c2502c' }],
        ['urn', 3, 0.6, { '*': '#d9a02e' }],
        ['broken', 1.4, 1, { '*': '#b8a7b8' }],
        ['column', 2, 0.7, { '*': '#d8c8cc' }],
        ['obelisk', 1, 0.7, { '*': '#4a3a6a' }],
        ['horse', 0.7, 1, { Marble: '#4a3a6a', '*': '#e0a93a' }],
      ],
      high: {
        often: 0.45,
        make: (s) => (b) => {
          const at = (k) => ({ x: s.x + s.nx * k, z: s.z + s.nz * k })
          if (s.q >= 0.2)
            return prop(
              b,
              'banner',
              { ...at(0.24), y: 2.8, turn: s.turn, size: 1.1 },
              { Main: s.r > 0.5 ? '#c21f35' : '#147a62', Metal: '#e8a52c' },
            )
          prop(b, 'torch', { ...at(0.2), y: 1.9, turn: s.turn }, { Fire: [0.4, 3.5, 1.6], '*': '#a8742c' })
          flame(b, s.x + s.nx * 0.36, 2.5, s.z + s.nz * 0.36, 0.7, [0.35, 3.6, 1.7])
        },
      },
      post(b, { x, z, nx, nz }) {
        const g = Math.abs(Math.round(x * 3 + z)) % 3
        b.box('#4b6b86', x, 0, z, 0.5, 0.28, 0.5, nx, nz)
        prop(b, 'urn', { x, y: 0.2, z, size: 0.5 }, { '*': '#d9a02e' })
        b.box('#fbb155', x, 0.75, z, 0.2, 1.4, 0.2, nx, nz)
        prop(b, 'basket', { x, y: 2.05, z, size: 0.5 }, { '*': '#d9a02e' })
        flame(b, x, 2.25, z, 0.95, g ? undefined : [0.35, 3.6, 1.7])
      },
    }),
  drawMenu: vista,
  booth: () =>
    studio(theme, {
      key: '#ffe0b0',
      rim: '#ff7a3a',
      fill: '#8a5a90',
      back(c, x, y, s, i) {
        c.fillStyle = ['#a31d33', '#12705c', '#c2742a'][i % 3]
        c.fillRect(x, y, s, s)
        c.save()
        c.beginPath()
        c.rect(x, y, s, s)
        c.clip()
        c.fillStyle = '#ffffff1c'
        for (let k = 0; k < 14; k += 2) {
          c.beginPath()
          c.moveTo(x + s / 2, y + s * 0.45)
          c.arc(x + s / 2, y + s * 0.45, s, (k * Math.PI) / 7, ((k + 1) * Math.PI) / 7)
          c.fill()
        }
        c.restore()
      },
    }),
  sprite: (kind) => olimpo.album.sprites[kind],
  map: {
    ink: '#2a0618',
    yellow: '#ffc53a',
    mint: '#2dd694',
    pink: '#e8283f',
    milk: '#ffe9b8',
    ground: '#12594c',
    road: '#2f8a70',
    church: '#e8a52c',
    civic: '#7a4a9c',
    shop: '#e8283f',
    block: '#5f1428',
    edge: '#2a0618',
    font: '"Caesar Dressing"',
    label: '700 16px "Alegreya Sans"',
  },
  balloon: { fill: '#3a0a1c', stroke: '#e8a52c' },
}
