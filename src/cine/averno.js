import city from '../../data/casco.json' with { type: 'json' }
import { maqueta } from '../maqueta/look.js'
import { vista } from '../materia/vista.js'
import { Motor, sheet, smooth, solid, studio, tree } from './motor.js'
import { dressing, flame, posts, prop, tone, wallLights } from './atrezo.js'
import { roofs, stone } from './piezas.js'

// A cursed night. Wet stone, braziers, low fog and the dead with embers for eyes.
const light = `
  ${stone}
  ${roofs}
  float lampCurve(float nl) { return max(nl, 0.) * .85 + .15; }
  vec3 sky(vec2 p) {
    vec3 c = mix(vec3(.16, .19, .25), vec3(.012, .018, .04), smoothstep(.45, 1., p.y));
    float cloud = fbm(vec2(p.x * 2.2 + time * .012, p.y * 5.5));
    vec2 q = p - vec2(.42, .80);
    float moon = length(q);
    c += vec3(.55, .60, .68) * (1. - smoothstep(.066, .070, moon)) * (.65 + .5 * noise(q * 34.));
    c += vec3(.20, .24, .34) * exp(-moon * 6.);
    c = mix(c, vec3(.05, .065, .10) + vec3(.16, .18, .22) * exp(-moon * 3.), smoothstep(.42, .78, cloud) * .85);
    float hill = .57 + .045 * sin(p.x * 2.9 + 1.) + .02 * noise(vec2(p.x * 14., 1.));
    return p.y < hill ? mix(vec3(.10, .12, .16), vec3(.03, .035, .05), smoothstep(.44, hill, p.y)) : c;
  }
  void surface(inout S s) {
    float fine = smoothstep(9., 20., metre);
    if (person(s)) { s.rough = .62; return; }
    float mark = smoothstep(.1, .7, s.shine);
    vec3 raw = s.tint;
    float l = lum(raw);
    vec3 cold = mix(vec3(l), raw, .42) * vec3(.80, .84, .92);
    if (ground(s)) {
      s.tint = cold * .62;
      vec3 c = paveStones(s, fine);
      s.rough = .42 + .4 * c.z;
      s.tint *= mix(1., .55, smoothstep(.5, .72, fbm(s.p.xz * .35)) * .8);
      // Dried blood in some corners.
      float blood = smoothstep(.70, .76, fbm(s.p.xz * .55 + 40.));
      s.tint = mix(s.tint, vec3(.12, .008, .006), blood * .75); s.rough = mix(s.rough, .25, blood);
    } else if (city(s) && s.shine < .05) {
      s.tint = cold * .60;
      if (flatTop(s) && s.p.y > 2.2) { tiles(s, fine); s.tint *= vec3(.62, .66, .82); }
      else if (abs(s.n.y) < .5) { ashlar(s, fine); s.tint *= mix(.45, 1., smoothstep(0., 2.6, s.p.y)); }
      s.rough = .72;
    } else if (leaf(s)) s.tint = mix(vec3(l), raw, .35) * vec3(.42, .50, .52) * (.6 + .6 * noise(s.p.xz * 5. + s.p.y * 4.));
    else if (s.shine < .05) s.tint = cold * .7;
    s.tint = mix(s.tint, raw, mark);
  }
  vec3 shade(S s) {
    float up = s.n.y * .5 + .5;
    vec3 c = vec3(.40, .52, .86) * s.sun * .62 + mix(vec3(.045, .05, .075), vec3(.11, .135, .20), up);
    if (hero.y > -.5) {
      vec3 d = hero + vec3(0., 3.2, 0.) - s.p; float r = length(d.xz);
      c += vec3(1., .80, .56) * .95 * exp(-r * r / 62.) * (.5 + .5 * max(dot(s.n, normalize(d)), 0.));
    }
    if (person(s)) { c = c * 1.45 + .05; c += vec3(.35, .48, .85) * pow(1. - max(dot(s.n, eye), 0.), 3.) * 1.2; }
    return c;
  }
  vec3 air(vec3 c, S s, vec3 haze) {
    float f = fbm(s.p.xz * .11 + vec2(time * .05, -time * .03)) * exp(-max(s.p.y, 0.) * .55);
    float hold = person(s) || s.shine > .3 ? .35 : 1.;
    c = mix(c, vec3(.075, .095, .13), clamp(f * 1.05 - .22, 0., .55) * hold);
    return c + haze * .17;
  }`
const finish = `
  float ember(vec2 q, float size) {
    vec2 n = floor(q), f = fract(q) - .5; vec2 h = hash2(n);
    float a = time * (1. + h.x) + h.y * 6.28;
    return (h.x > .86 ? 1. : 0.) * smoothstep(size, 0., length(f - vec2(sin(a) * .28, (h.y - .5) * .5))) * (.5 + .5 * sin(a * 3.));
  }
  vec3 finish(vec3 c) {
    vec2 q = vec2(v.x * aspect, v.y), w = hero.xz * .05;
    c += vec3(3., .85, .2) * (ember(q * 9. + vec2(w.x, -time * .55 - w.y), .07) + .6 * ember(q * 15. + vec2(w.x * 2., -time * .9), .09));
    c = film(c * 1.28);
    float l = lum(c);
    c = mix(c, c * mix(vec3(.72, .92, 1.2), vec3(1.12, 1., .86), smoothstep(.02, .45, l)), .75);
    c = screen(c);
    c = mix(vec3(lum(c)), c, 1.10);
    float r = length((v - vec2(.5, .52)) * vec2(1.05, 1.1));
    c *= mix(1., .34, smoothstep(.34, .82, r));
    return c + (hash(gl_FragCoord.xy + fract(time) * 91.) - .5) * .026;
  }`
const fire = tone('#ff7a26'),
  moss = tone('#59ff9a')
const theme = {
  genre: 'gothic',
  eyes: '#ff5a14',
  sun: [-0.55, 1, -0.5],
  aura: 1.1,
  threshold: 0.75,
  bloom: 0.6,
  light,
  finish,
  tint: (c, what) => (what === 'skin' ? c : mixTo(c, '#4a4652', 0.34)),
  flicker: (l, t) => 0.84 + 0.16 * Math.sin(t * 9 + l.i * 3) * Math.sin(t * 13.7 + l.i),
  lamps: [
    ...posts.map(({ x, z, nx, nz }) => ({
      x: x + nx * 0.3,
      y: 2.5,
      z: z + nz * 0.3,
      r: 9.5,
      c: fire,
      k: 2.3,
    })),
    ...city.plaza.lamps.map(([x, z]) => ({ x, y: 4.1, z, r: 10, c: fire, k: 2.1 })),
    ...wallLights((s) =>
      s.q < 0.34
        ? { x: s.x + s.nx * 0.75, y: 2.75, z: s.z + s.nz * 0.75, r: 7, c: s.r > 0.88 ? moss : fire, k: 1.7 }
        : null,
    ),
  ],
}
function mixTo(a, b, k) {
  const p = tone(a),
    q = tone(b)
  return (
    '#' +
    p
      .map((n, i) =>
        Math.round(255 * Math.min(1, n * (1 - k) + q[i] * k) ** (1 / 2.2))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
const iron = '#25242b'
export const averno = {
  ...maqueta,
  id: 'averno',
  name: 'Averno',
  type: {
    title: '"Grenze Gotisch"',
    text: '"Alegreya Sans"',
    edge: '#120a0a',
    ink: '#f0dcb0',
    paper: '#1c1416',
  },
  tilt: 0.86,
  sky: '#0a0d16',
  solid,
  smooth,
  tree,
  signals: ['#ff2b16', '#ffb347', '#5fc7ff'],
  tint: (c, shade, lit) =>
    c === '#fff19c'
      ? [7, 2.9, 0.8]
      : lit && ['#356071', '#65a8a4', '#7ebeba'].includes(c)
        ? [2.6, 1.15, 0.34]
        : c === '#356071'
          ? tone('#1c222c')
          : maqueta.tint(c),
  sheet: sheet({ sign: 1.25 }),
  fan: 0.4,
  bunting: 3,
  rig: (world) => new Motor(world, theme),
  furniture: () =>
    dressing({
      often: 0.62,
      list: [
        ['cross', 3, 0.5],
        ['tomb', 3, 0.45],
        ['slab', 2, 0.5],
        ['relic', 2, 0.5],
        ['ruin', 2, 0.7],
        ['calvary', 1, 0.6],
        ['fence', 4, 0.3],
        ['urn', 2, 0.6, { '*': '#6f6558' }],
        ['coffin', 1, 0.8, { '*': '#3f2c20' }, { spin: 2 }],
        ['barrel', 2, 0.65],
        ['bones', 2, 0.5, null, { spin: 3 }],
        [
          'candles',
          2,
          0.6,
          { Candle: '#e8d8b0', Gold: '#6b5324' },
          { make: (b, x, z) => flame(b, x, 1.86, z, 0.34) },
        ],
      ],
      high: {
        often: 0.34,
        make: (s) => (b) => {
          const x = s.x + s.nx * 0.2,
            z = s.z + s.nz * 0.2
          prop(b, 'torch', { x, y: 1.9, z, turn: s.turn }, { Fire: [5, 1.7, 0.4], '*': iron })
          flame(b, x + s.nx * 0.18, 2.55, z + s.nz * 0.18, 0.65, s.r > 0.88 ? [0.6, 4, 1.6] : undefined)
        },
      },
      post(b, { x, z, nx, nz }) {
        b.box('#201c31', x, 0, z, 0.36, 0.3, 0.36, nx, nz)
        b.box('#201c31', x, 0, z, 0.12, 1.9, 0.12, nx, nz)
        prop(b, 'basket', { x, y: 1.75, z, size: 0.55 }, { '*': iron })
        flame(b, x, 1.95, z, 0.95)
      },
    }),
  drawMenu: vista,
  booth: () =>
    studio(theme, {
      key: '#ffb070',
      rim: '#6f9cff',
      fill: '#3a4258',
      back(c, x, y, s) {
        const g = c.createRadialGradient(x + s * 0.5, y + s * 0.45, 10, x + s * 0.5, y + s * 0.5, s * 0.75)
        g.addColorStop(0, '#5a2f22')
        g.addColorStop(1, '#0f0b10')
        c.fillStyle = g
        c.fillRect(x, y, s, s)
      },
    }),
  sprite: (kind) => averno.album.sprites[kind],
  map: {
    ink: '#f0dcb0',
    yellow: '#ffb347',
    mint: '#5fc7ff',
    pink: '#e02a1a',
    milk: '#fff1d0',
    ground: '#2b2526',
    road: '#6d6156',
    church: '#b0482c',
    civic: '#5a6684',
    shop: '#a8742c',
    block: '#171316',
    edge: '#4a3c30',
    font: '"Grenze Gotisch"',
    label: '700 16px "Alegreya Sans"',
  },
  balloon: { fill: '#1c1416', stroke: '#a8742c' },
}
