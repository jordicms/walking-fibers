import * as T from 'three'
import { Batch } from '../geometry.js'
import { seeded } from '../paving.js'
import { card, curved, ground } from './materials.js'
import { Rig } from './rig.js'
import { drawGame, drawPerson, drawExtras, drawMenu, drawConcert, booth } from './scene.js'

// Limewash, sand and dome blue. The keys are the colours of the comic city.
const swap = {
  // façades
  '#f0a462': '#fbe0bd',
  '#ffc98d': '#fff6e8',
  '#ef8064': '#f7b79c',
  '#ffdeae': '#fffaf2',
  '#f5b27b': '#fbd9a4',
  '#f2d394': '#fdf0d8',
  '#80b9b1': '#bfe0dc',
  // roofs
  '#c05442': '#dd8560',
  '#dc7345': '#e89a6c',
  '#d98257': '#eba67c',
  '#a84c42': '#d2775a',
  '#cd5e44': '#e18d66',
  '#a84d42': '#c86f52',
  // trims: the black ink line turns into painted wood
  '#292439': '#5f7f96',
  '#262136': '#4b6b86',
  '#201c31': '#4a4f5c',
  '#242035': '#3e4049',
  '#51384e': '#c9b096',
  '#ffe3ac': '#fffdf6',
  '#fff0c8': '#fffdf6',
  '#356071': '#5f97b8',
  '#65a8a4': '#a5d3e6',
  '#7ebeba': '#a5d3e6',
  '#fbb155': '#fffdf6',
  '#ec4155': '#ff6f61',
  '#227979': '#2f9fa8',
  '#e9942b': '#ffb94a',
  '#bf3451': '#e4566d',
  '#256883': '#3a86c4',
  // pavement
  '#c49984': '#cdb694',
  '#dbb092': '#ead7b8',
  '#e0b699': '#eedcc0',
  '#dfb496': '#e8d4b4',
  '#deb295': '#ebd9bb',
  '#e4ba9e': '#f1e1c7',
  '#efd1ac': '#f8ecd6',
  '#75556222': '#e9b58a33',
  '#b17769': '#d9b893',
  '#ffda91': '#fff7e8',
  '#759e6b': '#a9cc7c',
  '#efc384': '#fff7e8',
  '#946f68': '#cdbca5',
  '#edc3a2': '#f6ead6',
  '#573e50': '#a9a29b',
  '#fae0b1': '#ffffff',
  '#5d5765': '#8f9ba8',
  '#9d7873': '#c3ad92',
  '#ebd4a9': '#ffffff',
  '#fbdaae66': '#ffffffaa',
  '#514854': '#7d858d',
  '#736a70': '#969ea6',
  '#4f4356': '#858d95',
  '#726571': '#98a0a8',
  '#53465b': '#858d95',
  '#fff1cf': '#ffffff',
  '#825854': '#d2ab84',
  '#523946': '#a8805f',
  '#716172': '#b7aca0',
  '#443843': '#8b6f5a',
  '#282134': '#6c7078',
  // plaza furniture, terrace, strings of flags
  '#ffb15e': '#e8b57c',
  '#ec3557': '#ff6f61',
  '#ffdf57': '#ffd04a',
  '#27b4aa': '#35b6c0',
  '#ff844a': '#ffffff',
  '#e89850': '#f3d2a2',
  '#ffb45c': '#f7dcb2',
  '#15878b': '#3a86c4',
  '#095463': '#2f74ae',
  '#f45545': '#ff6f61',
  '#ff9375': '#ffe1da',
}
// Painted shadows, stains and confetti disappear: this city has a real sun.
const clean = new Set([
  '#35295459',
  '#43244444',
  '#362039',
  '#3c294a66',
  '#39274258',
  '#49223c28',
  '#fffad429',
  '#36223960',
  '#21162d88',
])
for (const c of ['#f65756', '#ffdf69', '#59d9c6', '#dd8276', '#fdf0be']) clean.add(c)
const cache = new Map()
function tone(c) {
  if (!cache.has(c)) cache.set(c, new T.Color(swap[c] ?? c).toArray())
  return cache.get(c)
}

// Dyed sponge on a wooden stick, and card palm fronds.
function tree(x, z, r, isPalm) {
  const b = new Batch(),
    random = seeded(Math.floor(x * z))
  const h = isPalm ? 4.6 : 2.7
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      n = ((i + 1) * Math.PI) / 3
    const at = (k, y, w) => [x + Math.cos(k) * w, y, z + Math.sin(k) * w]
    b.quad(isPalm ? '#c79a6c' : '#a87850', at(a, 0, 0.24), at(n, 0, 0.24), at(n, h, 0.15), at(a, h, 0.15))
  }
  if (!isPalm) {
    const w = Math.min(2.2, r || 1.7)
    for (let i = 0; i < 6; i++) {
      const a = i * 1.26,
        d = i === 5 ? 0 : 0.5
      const blob = new T.IcosahedronGeometry(w * (0.56 + random() * 0.16), 2).translate(
        x + Math.cos(a) * w * d,
        h + 0.5 + (i === 5 ? w * 0.55 : random() * 0.4),
        z + Math.sin(a) * w * d,
      )
      const p = blob.attributes.position
      const tint = ['#8fbf62', '#7fb35a', '#9cc96c'][i % 3]
      for (let j = 0; j < p.count; j += 3)
        b.tri(tint, ...[0, 1, 2].map((k) => [p.getX(j + k), p.getY(j + k), p.getZ(j + k)]))
      blob.dispose()
    }
    return b.mesh()
  }
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      u = Math.cos(a),
      v = Math.sin(a),
      reach = 2.1 + random() * 0.5,
      drop = 0.35 + (i / 15) * 1.5
    const spine = (k) => [
      x + u * reach * k,
      h + 0.75 * Math.sin(k * 2.3) * (1.35 - i / 15) - drop * k * k,
      z + v * reach * k,
    ]
    for (let k = 0; k < 5; k++) {
      const p = spine(k / 5),
        q = spine((k + 1) / 5)
      for (const s of [-1, 1]) {
        const wide = (n) => 0.36 * Math.sin(Math.min(1, n / 5 + 0.18) * Math.PI) * s
        const side = ([a, b, c], n) => [a - v * wide(n), b - 0.14, c + u * wide(n)]
        b.quad(i % 3 ? '#5fae6b' : '#77bd6f', p, q, side(q, k + 1), side(p, k))
      }
    }
  }
  b.box('#c79a6c', x, h - 0.2, z, 0.5, 0.4, 0.5)
  return b.mesh()
}

export const maqueta = {
  id: 'maqueta',
  base: 'maqueta',
  type: { title: '"Titan One"', text: 'Fredoka', edge: '#1f5c9e', ink: '#1f5c9e', paper: '#ffffff' },
  name: 'Maqueta',
  tilt: 0.78,
  sky: '#f3b79a',
  shadows: true,
  res: 24,
  solid: card,
  smooth: curved,
  tint: (c) => tone(c),
  paint: (c) => (clean.has(c) ? '#0000' : (swap[c] ?? c)),
  sheet: (options, kind) =>
    new T.MeshLambertMaterial({ ...options, ...(kind === 'ground' && { clippingPlanes: ground }) }),
  tree,
  rig: (world) => new Rig(world),
  drawGame,
  drawPerson,
  drawExtras,
  drawMenu,
  drawConcert,
  booth,
  sprite: (kind) => maqueta.album.sprites[kind],
  map: {
    ink: '#28507e',
    yellow: '#ffc928',
    mint: '#1fb8ac',
    pink: '#ff5a5a',
    milk: '#ffffff',
    ground: '#f1e6d3',
    road: '#ffffff',
    church: '#3f7fc4',
    civic: '#9cc3dd',
    shop: '#ffcf8a',
    block: '#e2a582',
    edge: '#c98a66',
    font: '"Titan One"',
    label: '700 15px Fredoka',
  },
  balloon: { fill: '#ffffff', stroke: null },
}
