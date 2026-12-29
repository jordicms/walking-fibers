import { maqueta } from '../maqueta/look.js'
import { vista } from '../materia/vista.js'
import { Motor, sheet, smooth, solid, studio, tree } from './motor.js'
import { inks } from './piezas.js'

// Graphic novel at dusk: chunky felt-tip lines that tremble, flat inks out of register and hatched shadows.
const light = `
  float lampCurve(float nl) { return nl; }
  vec3 sky(vec2 p) {
    float w = .012 * sin(p.x * 9.) + .010 * sin(p.x * 23. + 2.);
    float k = floor((p.y - .5 + w) * 12.) / 6.;
    vec3 c = mix(vec3(1., .62, .25), vec3(.94, .22, .38), clamp(k * 1.5, 0., 1.)); c = mix(c, vec3(.17, .16, .45), clamp(k * 1.5 - .75, 0., 1.));
    vec2 q = p - vec2(.43, .76); if (length(q) < .125) c = vec3(1., .88, .52);
    float cloud = noise(vec2(p.x * 2.6 + time * .015, p.y * 13.)) * .7 + noise(vec2(p.x * 7., p.y * 26.)) * .3;
    if (cloud > .64 && p.y > .6) c = mix(c, vec3(1., .72, .55), .75);
    float a = .615 + .045 * sin(p.x * 3. + 1.) + .012 * sin(p.x * 17.);
    if (p.y < a) c = vec3(.30, .19, .46);
    if (p.y < a - .045 - .02 * sin(p.x * 5.)) c = vec3(.13, .33, .40);
    return c;
  }
  void surface(inout S s) {
    if (person(s) || s.shine > .3) return;
    vec3 t = s.tint; float l = lum(t);
    t = mix(vec3(l), t, 1.35);
    if (ground(s)) t = mix(vec3(.92, .60, .42), vec3(1., .80, .54), smoothstep(.25, .8, l)) * (.72 + .4 * l);
    s.tint = max(t, 0.);
  }
  vec3 shade(S s) {
    float k = smoothstep(.24, .27, s.sun);
    vec3 dark = ground(s) ? vec3(.46, .30, .58) : vec3(.40, .33, .72);
    if (person(s)) return mix(vec3(.95, .82, 1.20), vec3(1.42, 1.30, 1.15), k);
    return mix(dark, vec3(1.12, .96, .80), k) * (s.n.y > .6 ? 1. : .93);
  }
  vec3 air(vec3 c, S s, vec3 haze) { return c; }`
const finish = `
  ${inks}
  vec3 finish(vec3 c) {
    vec2 px = v / texel; float m = clamp(metre / 26., .6, 1.7), beat = floor(time * 7.);
    vec2 shake = (vec2(noise(px / (17. * m) + beat * 3.7), noise(px / (17. * m) + 31. + beat * 5.1)) - .5) * 2.6 * m;
    vec2 p = v + shake * texel;
    vec4 data = texture2D(tData, p); bool open = far(p) > range * .995;
    vec2 e = contour(p, (data.b > .8 ? 1.5 : 2.9) * m * (.45 + 1.1 * noise(px / (26. * m) + 7.)), (data.b > .8 ? .8 : 1.5) * m);
    // The colour plate is printed a little to one side of the black one.
    c = screen(texture2D(tLight, p + vec2(2.2, -1.6) * m * texel).rgb * 1.02);
    float l = lum(c), n = 6.; c *= mix(1., (floor(l * n) + .6) / n / max(l, .03), .35);
    c = mix(vec3(lum(c)), c, 1.12);
    float shine = texture2D(tData, p).g;
    if (!open) {
      float shadow = 1. - smoothstep(.22, .30, data.r);
      vec2 h = px / (5.4 * m); h += (noise(px / 60.) - .5) * 1.6;
      float up = normalAt(p).y, wayA = abs(fract(h.x * .72 + h.y * .72) - .5), wayB = abs(fract(h.x * .85 - h.y * .5) - .5);
      float line = 1. - smoothstep(.10, .17, wayA + .08 * noise(px / 9.));
      if (data.b < .4 && shine < .03) c = mix(c, vec3(.13, .08, .22), line * shadow * (up > .6 ? .55 : .42));
      // Dots on the light side of the walls.
      vec2 g = mat2(.8, -.6, .6, .8) * px / (7. * m); float dotty = smoothstep(.25, .17, length(fract(g) - .5));
      if (data.b < .4 && shine < .03 && up < .6) c = mix(c, c * vec3(.86, .74, .70), dotty * (1. - shadow) * .55);
    } else { vec2 g = mat2(.8, -.6, .6, .8) * px / (9. * m); c = mix(c, c * vec3(.80, .66, .78), smoothstep(.30, .2, length(fract(g) - .5)) * smoothstep(.55, 1., v.y) * .55); }
    c = mix(c, vec3(.07, .045, .10), max(e.x, e.y * .92) * (shine > .06 ? .35 : 1.));
    c *= .955 + .07 * noise(px * .8) ;
    return c;
  }`
const theme = {
  genre: 'plain',
  eyes: '#fff27a',
  sun: [-0.8, 0.85, 0.42],
  soft: 0.6,
  aura: 1.2,
  threshold: 9,
  bloom: 0,
  size: 1.7,
  frames: 9,
  head: 1.42,
  light,
  finish,
  lamps: [],
}
export const tinta = {
  ...maqueta,
  id: 'tinta',
  name: 'Viñeta',
  type: { title: 'Knewave', text: '"Patrick Hand"', edge: '#17101f', ink: '#17101f', paper: '#fff4dc' },
  tilt: 0.82,
  sky: '#f0683c',
  solid,
  smooth,
  tree,
  signals: ['#ff2f4f', '#ffd21f', '#1fc7c0'],
  sheet: sheet(),
  fan: 0.4,
  bunting: 3,
  rig: (world) => new Motor(world, theme),
  drawMenu: vista,
  booth: () => {
    const album = studio(theme, {
      key: '#fff0d8',
      rim: '#ff9a5a',
      fill: '#b0a0d0',
      back(c, x, y, s, i) {
        c.fillStyle = ['#ff7a4a', '#2fb0a8', '#ffc83a', '#e8436a', '#6a5ac0'][i % 5]
        c.fillRect(x, y, s, s)
        c.fillStyle = '#17101f26'
        for (let u = 0; u < 24; u++)
          for (let v = 0; v < 24; v++) c.fillRect(x + u * 12 + (v % 2) * 6, y + v * 12, 4, 4)
      },
    })
    // Posterised, like the rest of the page.
    const c = album.canvas.getContext('2d'),
      image = c.getImageData(0, 0, 864, 864),
      { data } = image
    for (let i = 0; i < data.length; i += 4) {
      const l = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255,
        k = (Math.floor(l * 5) + 0.7) / 5 / Math.max(l, 0.04)
      for (let j = 0; j < 3; j++) data[i + j] = l < 0.13 ? [23, 16, 31][j] : data[i + j] * k
    }
    c.putImageData(image, 0, 0)
    return { ...album, faces: album.canvas.toDataURL('image/jpeg', 0.9) }
  },
  sprite: (kind) => tinta.album.sprites[kind],
  map: {
    ink: '#17101f',
    yellow: '#ffd21f',
    mint: '#1fc7c0',
    pink: '#ff2f4f',
    milk: '#fff4dc',
    ground: '#ffc489',
    road: '#fff0d0',
    church: '#6a5ac0',
    civic: '#2fb0a8',
    shop: '#ffd21f',
    block: '#e86a45',
    edge: '#17101f',
    font: 'Knewave',
    label: '17px "Patrick Hand"',
  },
  balloon: { fill: '#fff4dc', stroke: '#17101f' },
}
