import { maqueta } from '../maqueta/look.js'
import { Matter, sheet, skin, surface } from './rig.js'
import { vista } from './vista.js'
import { portraits } from './portraits.js'

// Knitted in stocking stitch with thick wool. The figures, in a finer one.
const sky = `
  // A band of the jumper: skulls, palms and hearts, 11 stitches wide.
  float motif(vec2 g, int kind) {
    ivec2 p = ivec2(int(mod(g.x, 12.)), int(g.y));
    if (p.y < 0 || p.y > 8 || p.x > 10) return 0.;
    int skull[9] = int[9](0x0A8, 0x0F8, 0x1FC, 0x376, 0x327, 0x327, 0x3FE, 0x1FC, 0x0F8);
    int palm[9] = int[9](0x070, 0x020, 0x020, 0x020, 0x2AA, 0x5AD, 0x2FA, 0x1DC, 0x088);
    int row = kind == 0 ? skull[p.y] : palm[p.y];
    return float((row >> p.x) & 1);
  }
  vec3 sky(vec2 p) {
    vec2 q = metres(v) / vec2(.0001 + unit, unit * .8);
    vec2 g = floor(q) + vec2(600., 0.);
    float top = floor((.5 * span.y + origin.y) / (unit * .8));
    float y = top - floor(q.y);
    vec3 night = vec3(.13, .22, .38), milk = vec3(.95, .91, .82), red = vec3(.76, .20, .20), gold = vec3(.90, .64, .22), sea = vec3(.24, .50, .55);
    float band = mod(y, 34.);
    vec3 c = night;
    if (mod(g.x + 3. * floor(y / 4.), 6.) < 1. && mod(y, 4.) < 1.) c = milk;
    if (band > 6. && band < 32.) c = floor(y / 34.) == 1. ? sea : red;
    if (band == 7. || band == 31.) c = gold;
    if ((band == 9. || band == 29.) && mod(g.x, 2.) < 1.) c = milk;
    if (band >= 14. && band <= 24.) { c = milk; if (motif(vec2(g.x, 23. - band), int(mod(floor(g.x / 12.), 2.))) > .5) c = night; }
    return c;
  }`
const grade = `
  vec3 grade(vec3 c) { float l = lum(c); c = mix(vec3(l), c, 1.06); return c * vec3(1.04, 1., .95) * 1.02; }`
const knit = `
  // Gives the stitch, the light on it and where its yarn takes the colour from.
  vec4 stitch(vec2 p, float w, out vec2 seat, out float twist) {
    vec2 q = p / vec2(w, w * .8);
    float ix = floor(q.x), x = fract(q.x) - .5, y = q.y - abs(x) * 1.25 + .3;
    float iy = floor(y), fy = fract(y) - .5, leg = (abs(x) - .25) * 4.;
    seat = vec2(ix + .5, iy + .5) * vec2(w, w * .8);
    float round2 = 1. - leg * leg * .85 - fy * fy * 2.3;
    twist = sin((fy * 1.6 + leg * .42 + abs(x)) * 15.);
    float tilt = -leg * sign(x) * .5 + fy * .9;
    return vec4(ix, iy, clamp(round2, 0., 1.), tilt);
  }
  void main() {
    vec2 p = metres(v), seat; float twist;
    vec4 here = texture2D(tPlate, v);
    bool fine = here.a < .8;
    float w = fine ? unit * .5 : unit;
    vec4 s = stitch(p, w, seat, twist);
    vec4 c = texture2D(tPlate, clamp(screen(seat), .001, .999));
    if (!fine && c.a < .8) c.rgb = here.rgb;
    if (fine) c.rgb = mix(c.rgb, here.rgb, .62);
    float grain = hash(s.xy), px = pixels * (fine ? .5 : 1.);
    float detail = smoothstep(3.5, 7., px);
    float light = .50 + .58 * sqrt(s.z) + s.w * .16 + twist * .055 * detail;
    light = fine ? mix(1., light * 1.12, .55) : light * 1.09;
    vec3 col = c.rgb * light * (.95 + .10 * grain);
    col += (hash(gl_FragCoord.xy) - .5) * .035;
    // Loose fibres catch the light.
    col += .05 * smoothstep(.62, .9, noise(p * 26. + s.w)) * light;
    vec2 o = texel * 1.7;
    float ring = max(abs(texture2D(tPlate, v + o).a - texture2D(tPlate, v - o).a), abs(texture2D(tPlate, v + vec2(o.x, -o.y)).a - texture2D(tPlate, v + vec2(-o.x, o.y)).a));
    col *= 1. - .42 * smoothstep(.1, .45, ring) * smoothstep(.1, .3, here.a);
    gl_FragColor = vec4(col, 1.);
  }`
const swap = {
  '#f0a462': '#d9a441',
  '#ffc98d': '#efe3cc',
  '#ef8064': '#c8614a',
  '#ffdeae': '#efe3cc',
  '#f5b27b': '#dda59a',
  '#f2d394': '#9db08c',
  '#80b9b1': '#7fa9b8',
  '#c05442': '#8e2f3b',
  '#dc7345': '#b8523a',
  '#d98257': '#a84545',
  '#a84c42': '#6f2a3a',
  '#cd5e44': '#9c3b34',
  '#a84d42': '#6f2a3a',
  '#c49984': '#d3c3a4',
  '#dbb092': '#ead9b8',
  '#e0b699': '#eee0c2',
  '#dfb496': '#e6d4b0',
  '#deb295': '#ebdbbb',
  '#e4ba9e': '#f2e6cb',
  '#efd1ac': '#fbf5e6',
  '#573e50': '#6d7688',
  '#514854': '#59627a',
  '#736a70': '#717a8c',
  '#4f4356': '#5f687f',
  '#726571': '#747d8f',
  '#53465b': '#5f687f',
}
const wool = skin({ specular: '#000000', shininess: 1 })
export const lana = {
  ...maqueta,
  id: 'lana',
  name: 'Lana',
  type: { title: 'DynaPuff', text: 'DynaPuff', edge: '#25385c', ink: '#25385c', paper: '#f7eeda' },
  tint: (c) => maqueta.tint(swap[c] ?? c),
  paint: (c) => swap[c] ?? maqueta.paint(c),
  rig: (world) =>
    new Matter(world, {
      sky: 'uniform float unit;' + sky,
      grade,
      light: { skin: wool, sky: '#e6e6f2', bounce: '#cba58a', fill: 1.55, sun: '#ffe8c8', power: 2.35 },
      finish: surface(knit, 0.25, 5.2),
    }),
  sheet,
  drawMenu: vista,
  booth: () => portraits('lana'),
  sprite: (kind) => lana.album.sprites[kind],
  map: {
    ...maqueta.map,
    ink: '#25385c',
    yellow: '#e6a637',
    mint: '#3f8f8a',
    pink: '#c8373a',
    ground: '#efe3cc',
    road: '#8f98a8',
    block: '#9c3b34',
    edge: '#6f2a3a',
    church: '#3d6b9c',
    civic: '#7fa9b8',
    shop: '#d9a441',
    font: 'DynaPuff',
    label: '15px DynaPuff',
  },
  balloon: { fill: '#f7eeda', stroke: null },
}
