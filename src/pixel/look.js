import * as T from 'three'
import { rgb } from '../look.js'
import { furniture } from './lights.js'
import { Rig } from './rig.js'
import { drawGame, drawPerson, drawExtras, drawMenu, drawConcert, booth, tail } from './scene.js'

// Values above 1 shine by themselves: windows, bulbs and neon. The rest waits for a street lamp.
const lamp = [2.15, 1.75, 1.02],
  windows = {
    '#356071': [1.95, 1.42, 1.06],
    '#65a8a4': [2.1, 1.7, 1.12],
    '#7ebeba': [2.1, 1.7, 1.12],
  }
// Materials that turned muddy under sodium light.
const swap = {
  '#292439': '#3a2f52',
  '#adbf65': '#6fae5c',
  '#75aa63': '#4f9358',
  '#b8ca57': '#8cc466',
}
const clean = new Set([
  '#35295459',
  '#43244444',
  '#3c294a66',
  '#39274258',
  '#49223c28',
  '#fffad429',
  '#36223960',
  '#21162d88',
])
for (const c of ['#f65756', '#ffdf69', '#59d9c6', '#dd8276', '#fdf0be']) clean.add(c)

export const pixel = {
  id: 'pixel',
  base: 'pixel',
  name: '16 bits',
  tilt: 0.94,
  sky: '#0b0a1a',
  res: 10,
  solid: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  tint(c, shade, lit) {
    if (c === '#fff19c') return lamp
    if (lit && windows[c]) return windows[c]
    if (windows[c]) return rgb('#2c4a78')
    const [r, g, b] = rgb(swap[c] ?? c),
      k = 0.75 + 0.25 * shade
    return [r * k, g * k, b * k]
  },
  paint: (c) => (clean.has(c) ? '#0000' : (swap[c] ?? c)),
  sheet(options, kind) {
    const mat = new T.MeshBasicMaterial(options)
    if (kind === 'ground') {
      options.map.minFilter = options.map.magFilter = T.NearestFilter
      options.map.generateMipmaps = false
    }
    if (kind === 'sign') mat.color.setScalar(1.75)
    if (kind === 'shops') mat.color.setScalar(1.35)
    return mat
  },
  furniture,
  rig: (world) => new Rig(world),
  drawGame,
  drawPerson,
  drawExtras,
  drawMenu,
  drawConcert,
  booth,
  tail,
  sprite: (kind) => pixel.album.sprites[kind],
  mini: 72,
  map: {
    ink: '#0b0a1a',
    yellow: '#fdcf6b',
    mint: '#5fe0c6',
    pink: '#ff3b4e',
    milk: '#fffbe6',
    ground: '#2b2a57',
    road: '#6f7fb0',
    church: '#f5a34a',
    civic: '#146a82',
    shop: '#96343b',
    block: '#1f1c3f',
    edge: '#0b0a1a',
    font: '"Jersey 10"',
    label: '20px "Jersey 10"',
  },
}
