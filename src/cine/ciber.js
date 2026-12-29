import city from '../../data/casco.json' with { type: 'json' }
import { maqueta } from '../maqueta/look.js'
import { vista } from '../materia/vista.js'
import { Motor, sheet, smooth, solid, studio, tree } from './motor.js'
import { dressing, posts, prop, tone, wallLights } from './atrezo.js'
import { stone } from './piezas.js'

// Benicàssim, 2177. Rain, puddles that repeat the signs, steam and light tape on every floor.
const light = `
  ${stone}
  float lampCurve(float nl) { return max(nl, 0.) * .8 + .2; }
  vec3 neon(float h) { return h < .30 ? vec3(.05, .85, 1.) : h < .58 ? vec3(1., .10, .62) : h < .82 ? vec3(1., .42, .06) : vec3(.35, 1., .35); }
  float tower(vec2 p, float n, float base, float high) {
    float i = floor(p.x * n); return step(p.y, base + high * hash(vec2(i, n)) * (.4 + .6 * noise(vec2(i * .13, 4.))));
  }
  vec3 sky(vec2 p) {
    vec3 c = mix(vec3(.62, .12, .42), vec3(.03, .03, .10), smoothstep(.45, .95, p.y));
    c = mix(c, vec3(.03, .20, .34), .55 * smoothstep(.45, .8, noise(vec2(p.x * 1.7, p.y * 3. - time * .01))));
    for (int i = 0; i < 3; i++) {
      float k = float(i), n = 11. - k * 2.5; vec2 q = p + vec2(k * 3.7, 0.);
      if (tower(q, n, .60 - k * .035, .34 - k * .05) > .5) {
        c = mix(vec3(.30, .09, .27), vec3(.02, .025, .06), .45 + .25 * k);
        vec2 w = q * vec2(n * 7., 95.), id = floor(w), f = fract(w);
        float on = step(.52, p.y) * step(.80, hash(id)) * step(.25, f.x) * step(.35, f.y);
        c += neon(hash(id + 5.)) * on * (.30 + .22 * k);
        vec2 b = vec2(floor(q.x * n), k), g = fract(q * vec2(n, 1.));
        if (hash(b + 9.) > .60 && g.x > .3 && g.x < .55 && p.y > .57 && p.y < .66 + .1 * hash(b)) c = neon(hash(b)) * (1.2 + .8 * step(.5, fract(p.y * 46.)));
      }
    }
    c = mix(vec3(.05, .03, .10), c, smoothstep(.40, .52, p.y));
    return c + vec3(.45, .10, .40) * exp(-abs(p.y - .52) * 9.) * .5;
  }
  void surface(inout S s) {
    float fine = smoothstep(9., 20., metre), l = lum(s.tint);
    if (person(s)) { s.rough = .45; return; }
    if (s.shine > .3) return;
    if (ground(s)) {
      s.tint = mix(vec3(l), s.tint, .25) * vec3(.42, .46, .60) * .50;
      vec2 q = s.p.xz * mat2(.95, .31, -.31, .95);
      vec3 c = courses(q, vec2(2.4, 1.2));
      s.tint *= mix(1., mix(.45, 1., smoothstep(.01, .05, c.x)) * (.8 + .3 * c.y), fine) * (.7 + .5 * noise(q * 9.));
      float pool = smoothstep(.40, .60, fbm(s.p.xz * .23 + 5.));
      s.wet = .34 + .66 * pool; s.rough = mix(.42, .12, pool); s.tint *= mix(1., .45, pool);
      return;
    }
    if (leaf(s)) { s.tint = mix(vec3(.02, .10, .12), vec3(.05, .30, .26), noise(s.p.xz * 4. + s.p.y * 3.)); return; }
    if (!city(s)) { s.tint *= .35; return; }
    s.tint = mix(vec3(l), s.tint, .34) * vec3(.42, .45, .62) * .42;
    s.rough = .38;
    if (flatTop(s) && s.p.y > 2.2) {
      vec2 q = s.p.xz * mat2(.95, -.31, .31, .95), g = abs(fract(q / 1.6) - .5) * 1.6;
      float seam = smoothstep(.74, .79, max(g.x, g.y));
      s.tint *= mix(1., (1. - .55 * seam) * (.8 + .35 * hash(floor(q / 1.6))), fine);
    } else if (abs(s.n.y) < .5) {
      vec2 q = wall(s);
      vec3 c = courses(q, vec2(1.7, 1.05));
      s.tint *= mix(1., mix(.45, 1., smoothstep(.01, .04, c.x)) * (.75 + .4 * c.y), fine) * (.65 + .55 * noise(q * vec2(3., .5)));
      s.n = mix(s.n, bump(s, smoothstep(.0, .05, c.x) * .02), fine);
      // Tape of light under each floor, a different one per building.
      float house = hash(floor(s.p.xz / 14.) + 3.), y = s.p.y - 3.05, k = mod(y, 3.1);
      float tape = smoothstep(.075, .04, abs(k - .05)) * step(-.1, y) * step(.42, house);
      if (tape > .01) { s.tint = mix(s.tint, neon(fract(house * 7.3)), tape); s.shine = tape * (y < .6 ? 2.6 : 1.1); }
    }
  }
  vec3 shade(S s) {
    float up = s.n.y * .5 + .5;
    vec3 c = vec3(.52, .30, .78) * s.sun * .42 + mix(vec3(.10, .05, .15), vec3(.10, .17, .30), up);
    if (hero.y > -.5) { float r = length(s.p.xz - hero.xz); c += vec3(.60, .78, 1.) * .62 * exp(-r * r / 46.); }
    if (person(s)) { c = c * 1.7 + .12; c += mix(vec3(1., .12, .65), vec3(.1, .85, 1.), step(0., s.n.x)) * pow(1. - max(dot(s.n, eye), 0.), 2.5) * 1.9; }
    return c;
  }
  vec3 air(vec3 c, S s, vec3 haze) {
    float f = fbm(s.p.xz * .10 + vec2(-time * .06, time * .04)) * exp(-max(s.p.y, 0.) * .4);
    c = mix(c, vec3(.12, .07, .20), clamp(f * .8 - .22, 0., .4) * (person(s) || s.shine > .3 ? .3 : 1.));
    return c + haze * .10;
  }`
const finish = `
  float rain(vec2 q, float n) {
    q.x += q.y * .16; vec2 g = q * vec2(n, 2.4); g.y += time * (5.5 + hash(vec2(floor(g.x), 1.)) * 2.5) + hash(vec2(floor(g.x), 5.)) * 9.;
    vec2 id = floor(g), f = fract(g);
    return step(.72, hash(id)) * smoothstep(.10, .0, abs(f.x - .5)) * smoothstep(.0, .4, f.y) * smoothstep(.55, .45, f.y);
  }
  vec3 finish(vec3 c) {
    vec2 off = (v - .5) * .0022;
    c.r = mix(c.r, texture2D(tLight, v + off).r, .6); c.b = mix(c.b, texture2D(tLight, v - off).b, .6);
    vec2 q = vec2(v.x * aspect, v.y);
    c += vec3(.55, .75, 1.) * (rain(q, 70.) * .16 + rain(q + 3.1, 120.) * .08);
    c = screen(film(c * 1.22));
    float l = lum(c);
    c = mix(c, c * mix(vec3(.82, .92, 1.22), vec3(1.10, .97, 1.02), smoothstep(.05, .6, l)), .8);
    c = mix(vec3(l), c, 1.20);
    float r = length((v - .5) * vec2(1., 1.05));
    return c * mix(1., .5, smoothstep(.40, .86, r));
  }`
const hues = ['#0fd8ff', '#ff1f9e', '#ff7310', '#59ff59'].map((c) => tone(c))
const hue = (n) => hues[[0, 1, 2, 0, 1, 2, 3][Math.floor(n * 7) % 7]]
const post = ({ x, z }) => hue(Math.abs(Math.sin(x * 7.1 + z * 3.3)))
const theme = {
  genre: 'cyber',
  eyes: '#ff2050',
  sun: [0.5, 1, -0.4],
  aura: 1.5,
  threshold: 0.8,
  bloom: 0.62,
  mirror: true,
  light,
  finish,
  flicker: (l, t) => (l.i % 9 ? 1 : Math.sin(t * 31 + l.i) * Math.sin(t * 7.3) > 0.55 ? 0.35 : 1),
  lamps: [
    ...posts.map((p) => ({ x: p.x + p.nx * 0.6, y: 4.3, z: p.z + p.nz * 0.6, r: 10, c: post(p), k: 1.9 })),
    ...city.plaza.lamps.map(([x, z], i) => ({ x, y: 4.1, z, r: 10, c: hues[i % 3], k: 1.8 })),
    ...wallLights((s) =>
      s.q < 0.5 ? { x: s.x + s.nx * 1.2, y: 3.4, z: s.z + s.nz * 1.2, r: 8, c: hue(s.r), k: 1.7 } : null,
    ),
  ],
}
const metal = {
  Grey: '#2b2c38',
  DarkGrey: '#1b1c26',
  LightGrey: '#4a4c5e',
  Orange: '#c2571a',
  Black: '#14141c',
  MetalLight: '#5a5d70',
}
export const ciber = {
  ...maqueta,
  id: 'ciber',
  name: 'Ciberpunk',
  type: {
    title: '"Chakra Petch"',
    text: '"Chakra Petch"',
    edge: '#10081c',
    ink: '#dff7ff',
    paper: '#140f22',
  },
  tilt: 0.82,
  sky: '#2a0c26',
  solid,
  smooth,
  tree,
  signals: ['#ff1f4a', '#ffb01f', '#19e0ff'],
  tint: (c, shade, lit) => {
    if (c === '#fff19c') return [1.2, 5.2, 6]
    if (['#356071', '#65a8a4', '#7ebeba'].includes(c)) return lit ? [2.5, 1.5, 0.75] : tone('#141a2c')
    return maqueta.tint(c)
  },
  sheet: sheet({ sign: 2.6, shops: 1.5, mural: 1.25 }),
  fan: 0.4,
  bunting: 3,
  rig: (world) => new Motor(world, theme),
  furniture: () =>
    dressing({
      often: 0.55,
      list: [
        ['ac', 4, 0.45, metal],
        ['cargo', 3, 0.7, { Main: '#2e3346', Accent: '#c2571a', DarkAccent: '#7a3a18' }],
        ['loot', 2, 0.6, metal],
        ['computer', 1.6, 0.4, { ...metal, Screen: [0.2, 2.4, 3], Texture_Signs: [2.6, 0.5, 1.6] }],
        ['tv', 1.6, 0.35, { ...metal, Texture_Signs: [0.3, 2.2, 2.8] }, { y: 1.3 }],
      ],
      high: {
        often: 0.5,
        make: (s) => (b) => {
          const glow = hue(s.r).map((n) => n * 4.2 + 0.05)
          const at = (k) => ({ x: s.x + s.nx * k, z: s.z + s.nz * k })
          const paint = { ...metal, Texture_Signs: glow }
          if (s.q < 0.36)
            prop(b, 'signD', { ...at(0.72), y: 2.7, turn: s.turn + Math.PI / 2, size: 1.15 }, paint)
          else prop(b, 'small', { ...at(0.2), y: 3.3, turn: s.turn, size: 1.5 }, paint)
        },
      },
      post(b, p) {
        prop(
          b,
          'lamp',
          { x: p.x, z: p.z, turn: Math.atan2(p.nx, p.nz), size: 0.92 },
          { ...metal, Light: post(p).map((n) => n * 5 + 0.2) },
        )
      },
    }),
  drawMenu: vista,
  booth: () =>
    studio(theme, {
      key: '#ff4fb0',
      rim: '#22d6ff',
      fill: '#5a5488',
      back(c, x, y, s, i) {
        const g = c.createLinearGradient(x, y, x + s, y + s)
        g.addColorStop(0, i % 2 ? '#0b3550' : '#4a0f45')
        g.addColorStop(1, '#0d0a18')
        c.fillStyle = g
        c.fillRect(x, y, s, s)
      },
    }),
  sprite: (kind) => ciber.album.sprites[kind],
  map: {
    ink: '#dff7ff',
    yellow: '#ffb01f',
    mint: '#19e0ff',
    pink: '#ff1f7a',
    milk: '#ffffff',
    ground: '#191629',
    road: '#2f6a86',
    church: '#ff1f7a',
    civic: '#6a55c8',
    shop: '#ff8a1f',
    block: '#0f0c1b',
    edge: '#3a2f66',
    font: '"Chakra Petch"',
    label: '700 14px "Chakra Petch"',
  },
  balloon: { fill: '#140f22', stroke: '#19e0ff' },
}
