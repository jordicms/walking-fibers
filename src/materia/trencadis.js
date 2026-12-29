import { maqueta } from '../maqueta/look.js'
import { Matter, sheet, skin, surface } from './rig.js'
import { vista } from './vista.js'
import { portraits } from './portraits.js'

// Broken tiles set in lime mortar. The figures are glazed porcelain.
const sky = `
  vec3 sky(vec2 p) {
    vec2 q = vec2((p.x - .5) * aspect, p.y), s = q - vec2(.50, .80);
    float r = length(s), a = atan(s.y, s.x);
    vec3 c = mix(vec3(.98, .80, .35), vec3(.10, .62, .72), smoothstep(.46, .70, q.y));
    c = mix(c, vec3(.08, .25, .62), smoothstep(.66, 1.02, q.y + .05 * sin(a * 3. + r * 9.)));
    // Rings and rays of a modernist sun.
    float ray = step(.0, sin(a * 14. + time * .12)), ring = floor(r * 11.);
    if (r < .40) c = mix(c, ray > .5 ? vec3(1., .80, .22) : vec3(.97, .52, .16), .85);
    if (r < .24) c = mod(ring, 2.) < 1. ? vec3(1., .95, .80) : vec3(.93, .30, .20);
    if (r < .17) c = vec3(1., .78, .16);
    if (r < .07) c = vec3(1., .97, .85);
    // Below the town, the sea.
    if (p.y < .4) {
      float wave = fract(q.y * 15. + .22 * sin(q.x * 13. + time * .3));
      return wave < .2 ? vec3(.97, .97, .90) : wave < .55 ? vec3(.12, .66, .72) : vec3(.10, .34, .72);
    }
    float ridge = .575 + .05 * sin(q.x * 2.6 + 1.) + .022 * sin(q.x * 7.);
    if (p.y < ridge) c = mix(vec3(.10, .50, .42), vec3(.16, .36, .62), step(.5, fract(p.y * 24. - q.x * 2.)));
    return c;
  }`
const grade = `
  vec3 grade(vec3 c) { float l = lum(c); return mix(vec3(l), c, 1.62) * vec3(1.03, 1.01, .97); }`
const mosaic = `
  void main() {
    vec4 here = texture2D(tPlate, v);
    vec2 q = metres(v) / unit, n = floor(q), f = fract(q), mg = vec2(0.), mr = vec2(0.);
    float best = 9.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(i, j), r = g + .5 + (hash4(n + g).xy - .5) * .86 - f;
      float d = dot(r, r);
      if (d < best) { best = d; mr = r; mg = g; }
    }
    float edge = 9.; vec2 out2 = vec2(0.);
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
      vec2 g = mg + vec2(i, j), r = g + .5 + (hash4(n + g).xy - .5) * .86 - f;
      if (dot(mr - r, mr - r) < 1e-5) continue;
      vec2 way = normalize(r - mr);
      float d = dot(.5 * (mr + r), way);
      if (d < edge) { edge = d; out2 = way; }
    }
    vec2 id = n + mg;
    vec4 h = hash4(id * 1.3 + 9.);
    vec4 tile = texture2D(tPlate, clamp(v + mr * unit / span, .001, .999));
    if (tile.a < .8) tile = vec4(here.a < .8 ? tile.rgb : here.rgb, 1.);
    float l = lum(tile.rgb);
    vec3 col = tile.rgb * mix(.80 + .36 * h.x, .93 + .12 * h.x, smoothstep(.55, .85, l)) + (h.yzw - .5) * .05;
    // A pale crackle in some tiles, a second glaze in others.
    if (h.w > .93) col = mix(col, vec3(1., .98, .93) * (.35 + .65 * l), .55);
    float px = 1. / pixels;
    float bevel = 1. - smoothstep(.03, .20, edge);
    // The sun slides over the glaze while you walk.
    vec2 roll = .22 * vec2(sin(origin.x * .23 + h.x * 6.), cos(origin.y * .31 + h.y * 6.));
    vec3 N = normalize(vec3((h.yz - .5) * .62 + roll + out2 * bevel * .95, 1.));
    vec3 L = normalize(vec3(-.45, .62, .75));
    float glint = pow(max(dot(N, normalize(L + vec3(0., 0., 1.))), 0.), 60.);
    col = col * (.80 + .27 * dot(N, L)) + glint * (.40 - .28 * smoothstep(.55, .85, l));
    vec3 lime = vec3(.96, .93, .86) * (.50 + .40 * smoothstep(.05, .75, lum(here.rgb))) * (.93 + .1 * noise(q * 9.));
    float joint = 1. - smoothstep(.052, .052 + 1.4 * px, edge);
    col = mix(col, lime, joint);
    col *= 1. - .22 * (1. - smoothstep(.05, .14, edge)) * (1. - joint);
    float body = 1. - smoothstep(.6, .92, here.a);
    vec2 o = texel * 1.6;
    float ring = max(max(abs(texture2D(tPlate, v + vec2(o.x, 0.)).a - here.a), abs(texture2D(tPlate, v - vec2(o.x, 0.)).a - here.a)),
      max(abs(texture2D(tPlate, v + vec2(0., o.y)).a - here.a), abs(texture2D(tPlate, v - vec2(0., o.y)).a - here.a)));
    col = mix(col, here.rgb, body);
    col = mix(col, vec3(.05, .13, .36), smoothstep(.12, .4, ring) * .8 * smoothstep(.1, .3, here.a));
    gl_FragColor = vec4(col, 1.);
  }`

// Cobalt and turquoise roofs, white, saffron and copper-green walls, streets of pale water.
const swap = {
  '#f0a462': '#fbf7ea',
  '#ffc98d': '#ffcb3d',
  '#ef8064': '#ff7f50',
  '#ffdeae': '#fbf7ea',
  '#f5b27b': '#9fdccb',
  '#f2d394': '#fbf7ea',
  '#80b9b1': '#46b8d8',
  '#c05442': '#1f55b5',
  '#dc7345': '#17a2b0',
  '#d98257': '#2c78d6',
  '#a84c42': '#1b3f94',
  '#cd5e44': '#2aa88a',
  '#a84d42': '#1b3f94',
  '#292439': '#1d3b86',
  '#262136': '#1d3b86',
  '#573e50': '#7fb4cf',
  '#514854': '#5f97bb',
  '#736a70': '#7db0cc',
  '#4f4356': '#6ca3c4',
  '#726571': '#84b6d0',
  '#53465b': '#6ca3c4',
  '#c49984': '#e2bf74',
  '#dbb092': '#f3d795',
  '#e0b699': '#f7dfa6',
  '#dfb496': '#eccb82',
  '#deb295': '#f3d795',
  '#e4ba9e': '#fbe9bd',
  '#efd1ac': '#fdf0c8',
}
const glaze = skin({ specular: '#b9c4d6', shininess: 95 })
export const trencadis = {
  ...maqueta,
  id: 'trencadis',
  name: 'Trencadís',
  type: {
    title: '"Elsie Swash Caps"',
    digits: 'Federo',
    text: 'Federo',
    edge: '#17377f',
    ink: '#17377f',
    paper: '#fffaf0',
  },
  tint: (c) => maqueta.tint(swap[c] ?? c),
  paint: (c) => swap[c] ?? maqueta.paint(c),
  rig: (world) =>
    new Matter(world, {
      sky,
      grade,
      light: { skin: glaze, sky: '#eef0ff', bounce: '#ecc99a', fill: 1.5, sun: '#fff0d0', power: 2.6 },
      finish: surface(mosaic, 0.37, 6.4),
    }),
  sheet,
  drawMenu: vista,
  booth: () => portraits('trencadis'),
  sprite: (kind) => trencadis.album.sprites[kind],
  map: {
    ...maqueta.map,
    ink: '#17377f',
    yellow: '#ffc629',
    mint: '#12a3a0',
    pink: '#e5452f',
    ground: '#f6ecd3',
    road: '#8fc4da',
    block: '#2c78d6',
    edge: '#17377f',
    church: '#ff7f50',
    civic: '#46b8d8',
    shop: '#ffcb3d',
    font: '"Elsie Swash Caps"',
    label: '16px Federo',
  },
  balloon: { fill: '#fffaf0', stroke: '#17377f' },
}
