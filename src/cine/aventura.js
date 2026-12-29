import { maqueta } from '../maqueta/look.js'
import { vista } from '../materia/vista.js'
import { Motor, sheet, smooth, solid, studio, tree } from './motor.js'
import { dressing, prop } from './atrezo.js'
import { roofs, stone } from './piezas.js'

// Tabletop adventure in the last sun of the afternoon: warm stone, moss, linen and a combat grid.
const light = `
  ${stone}
  ${roofs}
  float lampCurve(float nl) { return max(nl, 0.); }
  vec3 sky(vec2 p) {
    float h = clamp((p.y - .5) * 2., 0., 1.);
    vec3 c = mix(vec3(1.25, .92, .60), vec3(.22, .42, .72), pow(h, .62));
    vec2 q = p - vec2(.46, .72);
    c += vec3(1.6, 1.05, .5) * exp(-length(q) * 5.) + vec3(6., 5., 3.6) * (1. - smoothstep(.030, .034, length(q)));
    float cloud = fbm(vec2(p.x * 1.7 + time * .008, p.y * 6.));
    c = mix(c, vec3(1.35, 1.05, .86), smoothstep(.48, .78, cloud) * .7);
    float a = .625 + .05 * sin(p.x * 2.3 + 1.4) + .05 * fbm(vec2(p.x * 3., 2.)), b = .565 + .035 * sin(p.x * 3.7) + .03 * fbm(vec2(p.x * 6., 7.));
    if (p.y < a) c = mix(vec3(.86, .74, .62), vec3(.40, .46, .56), smoothstep(.5, a, p.y));
    if (p.y < b) c = mix(vec3(.62, .56, .40), vec3(.20, .28, .20), smoothstep(.46, b, p.y));
    return c;
  }
  void surface(inout S s) {
    float fine = smoothstep(9., 20., metre);
    if (person(s)) { s.rough = .75; return; }
    if (s.shine > .3) return;
    float l = lum(s.tint);
    vec3 warm = mix(vec3(l), s.tint, .86) * vec3(1., .94, .84);
    if (ground(s)) {
      s.tint = warm * .66;
      vec3 c = paveStones(s, fine);
      float worn = fbm(s.p.xz * .28), moss = smoothstep(.50, .68, fbm(s.p.xz * .5 + 13.)) * smoothstep(.24, .02, c.x);
      s.tint *= .72 + .55 * worn;
      s.tint = mix(s.tint, vec3(.12, .20, .045), moss * .85);
    } else if (leaf(s)) s.tint = pow(s.tint, vec3(1.35)) * (.55 + .8 * noise(s.p.xz * 4. + s.p.y * 3.));
    else if (city(s)) {
      s.tint = warm * .74;
      if (flatTop(s) && s.p.y > 2.2) { tiles(s, fine); s.tint *= vec3(1.02, .86, .74); }
      else if (abs(s.n.y) < .5) {
        // Plaster that has come off down below and shows the masonry.
        vec2 q = wall(s);
        float bare = smoothstep(.40, .56, fbm(q * .7 + 3.) + .30 * smoothstep(3., 0., s.p.y) - .02);
        S raw = s; raw.tint = mix(vec3(l), s.tint, .5) * vec3(.80, .70, .56); ashlar(raw, fine);
        s.tint = mix(s.tint * (.84 + .24 * fbm(q * 1.6)), raw.tint, bare); s.n = normalize(mix(s.n, raw.n, bare));
        s.tint *= mix(.62, 1., smoothstep(0., 1.8, s.p.y + noise(q * 2.)));
      }
    }
  }
  vec3 shade(S s) {
    float up = s.n.y * .5 + .5;
    vec3 c = vec3(1.32, 1.02, .66) * s.sun * 1.85 + mix(vec3(.25, .18, .13), vec3(.30, .37, .50), up);
    if (person(s)) c += vec3(.9, .72, .45) * pow(1. - max(dot(s.n, eye), 0.), 3.) * .7 + .10;
    // The grid of the board, only around whoever is playing.
    if (ground(s) && hero.y > -.5) {
      vec2 g = abs(fract(s.p.xz / 1.5) - .5) * 1.5;
      float line = 1. - smoothstep(.0, .045, .75 - max(g.x, g.y));
      float r = length(s.p.xz - hero.xz);
      c += vec3(1., 1.05, 1.1) * line * .55 * smoothstep(9., 4., r);
    }
    return c;
  }
  vec3 air(vec3 c, S s, vec3 haze) {
    float dust = fbm(s.p.xz * .06 + time * .02);
    return c + vec3(1., .72, .40) * .055 * dust;
  }`
const finish = `
  vec3 finish(vec3 c) {
    c = film(c * .80);
    c = screen(c);
    float l = lum(c);
    c = mix(vec3(l), c, 1.16);
    c = mix(c, c * mix(vec3(.90, .97, 1.10), vec3(1.05, 1.0, .92), smoothstep(.15, .8, l)), .8);
    float r = length((v - .5) * vec2(1., 1.05));
    return c * mix(1., .66, smoothstep(.42, .86, r));
  }`
const theme = {
  genre: 'quest',
  sun: [-0.85, 0.82, 0.5],
  soft: 3,
  aura: 1.6,
  threshold: 1.15,
  bloom: 0.34,
  light,
  finish,
  lamps: [],
}
const linen = { RoofTiles_Red: '#a5382c', Beige: '#dbc9a0' }
export const aventura = {
  ...maqueta,
  id: 'aventura',
  name: 'Aventura',
  type: { title: 'Almendra', text: '"Alegreya Sans"', edge: '#33231a', ink: '#33231a', paper: '#f4e6c6' },
  tilt: 0.8,
  sky: '#d8b088',
  solid,
  smooth,
  tree,
  signals: ['#ff4a2e', '#ffd36a', '#58c8ff'],
  sheet: sheet(),
  fan: 0.4,
  bunting: 3,
  rig: (world) => new Motor(world, theme),
  furniture: () =>
    dressing({
      often: 0.7,
      list: [
        ['barrel', 4, 0.65],
        ['crate', 3, 0.75],
        ['cart', 1, 1, linen, { spin: 0.2 }],
        ['hay', 2, 0.6],
        ['sack', 3, 0.5],
        ['vase', 3, 0.6, { '*': '#b5673c' }],
        ['urn', 2, 0.6, { '*': '#c9b691' }],
        ['broken', 0.7, 1.1, { '*': '#c9bb9c' }],
        ['well', 0.4, 1.2, { Celing: '#8f3f2c' }],
      ],
      high: {
        often: 0.3,
        make: (s) => (b) =>
          prop(
            b,
            'banner',
            { x: s.x + s.nx * 0.24, y: 2.9, z: s.z + s.nz * 0.24, turn: s.turn },
            { Main: s.r > 0.5 ? '#a5302c' : '#2c5f8f' },
          ),
      },
    }),
  drawMenu: vista,
  booth: () =>
    studio(theme, {
      key: '#ffdca0',
      rim: '#9cc8ff',
      fill: '#8a8478',
      back(c, x, y, s) {
        const g = c.createRadialGradient(x + s * 0.4, y + s * 0.35, 10, x + s * 0.5, y + s * 0.5, s * 0.8)
        g.addColorStop(0, '#c7ab78')
        g.addColorStop(1, '#4d4436')
        c.fillStyle = g
        c.fillRect(x, y, s, s)
      },
    }),
  sprite: (kind) => aventura.album.sprites[kind],
  map: {
    ink: '#33231a',
    yellow: '#e2a63a',
    mint: '#2f7f9c',
    pink: '#b8322a',
    milk: '#fffaf0',
    ground: '#e6d3a8',
    road: '#fbf0d2',
    church: '#4b7ea8',
    civic: '#8fa8ae',
    shop: '#dda04a',
    block: '#b98a5c',
    edge: '#6b4a30',
    font: 'Almendra',
    label: '700 16px "Alegreya Sans"',
  },
  balloon: { fill: '#f4e6c6', stroke: '#6b4a30' },
}
