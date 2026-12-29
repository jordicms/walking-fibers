import { nearest, bytes } from './palette.js'

// Another console can swap the inks and the outline.

// Pixel characters, 34 × 46 with the feet at (17, 43), facing right. Each one is assembled from
// a shared skeleton and its own hair, clothes and object, then gets a one-pixel outline.
export const W = 34,
  H = 46,
  footX = 17,
  footY = 43
const room = 6 // Above the head, for the tallest hats
const floor = footY - room
const line = '#0b0a1a'
const human = ['#ad7a5c', '#e8a070', '#ffc896'],
  green = ['#26694a', '#479450', '#86bf5a'],
  teal = ['#17463f', '#1fa5a5', '#5fe0c6'],
  olive = ['#5b3a3f', '#86bf5a', '#cfe57f']
const black = ['#15132b', '#241f4a', '#4b3a78'],
  brown = ['#3a2432', '#5b3a3f', '#84564b'],
  white = ['#97a9cc', '#c6d3e3', '#fffbe6'],
  red = ['#96343b', '#ff3b4e', '#ff9db0'],
  denim = ['#1d2f63', '#2c56a0', '#4f8fd6'],
  gold = ['#e27540', '#fdcf6b', '#fff0a8'],
  grey = ['#3a3c73', '#6f7fb0', '#97a9cc'],
  pink = ['#7d2a76', '#ec5a8f', '#ff9db0'],
  cyan = ['#146a82', '#1fa5a5', '#5fe0c6'],
  orange = ['#96343b', '#e27540', '#f5a34a'],
  khaki = ['#3a2432', '#84564b', '#ad7a5c'],
  violet = ['#34285e', '#6b5596', '#9a84b8']

const crew = {
  tu: { hair: 'curly', tone: brown, beard: brown, shirt: grey, legs: denim, shoes: white, hold: 'pad' },
  fede: {
    hair: 'quiff',
    tone: black,
    goatee: black,
    shirt: denim,
    bars: red[1],
    legs: denim,
    shoes: white,
    bare: true,
    hold: 'ball',
  },
  david: { hair: 'short', tone: brown, beard: khaki, shirt: white, legs: grey, shoes: orange },
  rafa: { hair: 'none', tone: brown, shirt: black, legs: grey, shoes: white, angry: true },
  nico: {
    hair: 'spikes',
    tone: black,
    shirt: white,
    sleeveless: true,
    legs: cyan,
    shoes: gold,
    bare: true,
    hold: 'harpoon',
  },
  migue: {
    hair: 'curly',
    tone: black,
    beard: brown,
    shirt: white,
    bars: '#15132b',
    legs: black,
    shoes: white,
    bare: true,
    hold: 'brick',
  },
  javier: { hair: 'mop', tone: brown, shades: true, shirt: black, legs: denim, shoes: white, hold: 'pizza' },
  carlos: {
    hair: 'short',
    tone: brown,
    beard: grey,
    shirt: violet,
    badge: '#fdcf6b',
    legs: khaki,
    shoes: brown,
  },
  pepe: {
    hair: 'quiff',
    tone: khaki,
    beard: khaki,
    visor: true,
    shirt: ['#3a2432', '#ad7a5c', '#d3a578'],
    legs: denim,
    shoes: brown,
    hold: 'orange',
  },
  hero: {
    hair: 'pony',
    tone: black,
    band: red,
    shirt: black,
    legs: red,
    shoes: black,
    angry: true,
    hold: 'horn',
    pack: cyan,
  },
}
// The other three musicians are human. Instrument poses keep the feet planted.
const musicians = {
  bassist: {
    hair: 'mop',
    tone: brown,
    beard: brown,
    shirt: violet,
    legs: black,
    shoes: white,
    instrument: 'bass',
  },
  guitarist: {
    hair: 'long',
    tone: khaki,
    band: red,
    shirt: black,
    legs: denim,
    shoes: black,
    instrument: 'electric',
  },
  drummer: {
    hair: 'spikes',
    tone: black,
    shirt: red,
    legs: black,
    shoes: black,
    instrument: 'drums',
    sleeveless: true,
  },
}
const horde = {
  fiber: {
    skin: green,
    dead: true,
    hair: 'short',
    tone: brown,
    hat: 'bucket',
    shirt: red,
    dots: '#fdcf6b',
    legs: denim,
    shoes: white,
    bare: true,
    band2: '#5fe0c6',
  },
  roto: {
    skin: teal,
    dead: true,
    hair: 'dreads',
    tone: brown,
    hat: 'rasta',
    shirt: gold,
    hoops: ['#479450', '#ff3b4e'],
    legs: khaki,
    shoes: brown,
    bare: true,
  },
  corb: {
    skin: olive,
    dead: true,
    hair: 'sides',
    tone: grey,
    beard: grey,
    shirt: black,
    badge: '#fdcf6b',
    legs: denim,
    shoes: black,
    wide: true,
    mug: true,
  },
  tren: {
    skin: olive,
    dead: true,
    hair: 'sides',
    tone: brown,
    hat: 'cap',
    cap: red,
    shirt: cyan,
    hoops: ['#fffbe6', '#fffbe6'],
    legs: khaki,
    shoes: brown,
    wide: true,
  },
  boss: {
    skin: olive,
    dead: true,
    hair: 'sides',
    tone: grey,
    moustache: white,
    hat: 'peak',
    shirt: denim,
    buttons: '#fdcf6b',
    legs: black,
    shoes: black,
    wide: true,
  },
  robe: {
    skin: green,
    dead: true,
    hair: 'long',
    tone: brown,
    shirt: pink,
    legs: black,
    shoes: black,
    guitar: true,
  },
}
const looks = [
  [red, black, 'bun'],
  [cyan, brown, 'pony'],
  [orange, black, 'long'],
  [cyan, orange, 'bun'],
  [white, black, 'pony'],
  [violet, gold, 'bun'],
  [orange, brown, 'long'],
  [denim, khaki, 'bun'],
  [red, brown, 'short', { beard: brown, hoops: ['#fffbe6', '#fffbe6'] }],
  [cyan, black, 'short', { hat: 'cap', cap: cyan }],
  [pink, khaki, 'short', { beard: khaki }],
  [denim, black, 'short', { hat: 'cap', cap: denim }],
  [violet, khaki, 'short', { beard: khaki, hoops: ['#fffbe6', '#fffbe6'] }],
  [cyan, brown, 'long'],
]
const kids = [
  [red, brown, 'pony'],
  [cyan, khaki, 'short', { hat: 'cap', cap: cyan }],
  [violet, black, 'bun'],
  [gold, khaki, 'short', { hat: 'cap', cap: gold }],
]
const neighbour = ([shirt, tone, hair, more]) => ({
  hair,
  tone,
  shirt,
  legs: more ? denim : shirt,
  shoes: white,
  bare: !more,
  ...more,
})
function sheet(kind) {
  if (kind.startsWith('guest')) return neighbour(looks[Number(kind.slice(5))])
  if (kind.startsWith('kid')) return { ...neighbour(kids[Number(kind.slice(3))]), kid: true }
  return crew[kind] ?? musicians[kind] ?? horde[kind] ?? crew.tu
}

function draw(kind, frame, pose) {
  const d = sheet(kind)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d', { willReadFrequently: true })
  g.translate(0, room)
  const R = (tone, x, y, w = 1, h = 1) => {
    g.fillStyle = tone
    g.fillRect(x, y, w, h)
  }
  const skin = d.skin ?? human
  const back = pose === 'back',
    sit = pose === 'sit' || back
  const stride = d.instrument ? 0 : [0, 1, 0, -1][frame]
  const bob = frame % 2 ? 1 : 0
  const short = d.kid ? 4 : 0
  // Legs, 8 pixels tall
  const hip = floor - 9 + short
  if (sit) {
    if (!back) {
      R(d.bare ? skin[1] : d.legs[1], 11, floor - 7, 11, 3)
      R(d.bare ? skin[0] : d.legs[0], 11, floor - 5, 11, 1)
      R(d.bare ? skin[1] : d.legs[1], 13, floor - 4, 3, 2)
      R(d.bare ? skin[1] : d.legs[1], 19, floor - 4, 3, 2)
      R(d.shoes[2], 13, floor - 2, 4, 2)
      R(d.shoes[2], 19, floor - 2, 4, 2)
    }
  } else
    for (const s of [-1, 1]) {
      const far = s > 0
      const x = (far ? 18 : 13) + stride * s * 3,
        up = stride * s > 0 ? 1 : 0
      const tone = d.legs[far ? 0 : 1],
        long = floor - hip - 2 - up
      R(tone, x, hip, 4, d.bare ? Math.min(3, long) : long)
      if (d.bare) R(skin[far ? 0 : 1], x, hip + 3, 3, Math.max(0, long - 3))
      R(d.shoes[far ? 0 : 1], x, floor - 2 - up, 5, 2)
      R(d.shoes[far ? 1 : 2], x + 2, floor - 2 - up, 3, 1)
    }
  const lift = sit ? 0 : bob
  g.save()
  g.translate(0, (sit ? 3 : 0) - lift + short)
  // Body
  const wide = d.wide ? 1 : 0
  const x0 = 11 - wide,
    bw = 12 + wide * 2,
    top = 20
  if (d.pack) (R(d.pack[1], x0 - 3, top + 1, 4, 7), R(d.pack[0], x0 - 3, top + 6, 4, 2))
  R(d.shirt[1], x0, top + 1, bw, 9)
  R(d.shirt[1], x0 + 1, top, bw - 2, 1)
  R(d.shirt[0], x0, top + 2, 2, 8)
  R(d.shirt[0], x0, top + 9, bw, 1)
  R(d.shirt[2], x0 + bw - 3, top + 1, 2, 3)
  if (d.bars) for (const x of [12, 16, 20]) R(d.bars, x, top + 1, 2, 9)
  if (d.hoops) {
    R(d.hoops[0], x0, top + 4, bw, 2)
    R(d.hoops[1], x0, top + 8, bw, 2)
  }
  if (d.dots && !back)
    for (const [x, y] of [
      [13, 3],
      [18, 2],
      [15, 6],
      [20, 6],
    ])
      (R(d.dots, x, top + y, 2, 2), R('#fffbe6', x, top + y))
  if (d.badge) (R(d.badge, 18, top + 3, 2, 3), R(d.badge, 17, top + 5, 2, 3))
  if (d.buttons) for (const y of [2, 5, 8]) R(d.buttons, 18, top + y, 2, 1)
  if (kind === 'tu') (R('#fffbe6', 17, top, 3, 3), R(d.shirt[0], 18, top + 3, 1, 7))

  // Head, 14 × 13
  const hx = 10,
    hy = 6 + (frame % 2 && d.dead ? 1 : 0)
  g.save()
  g.translate(hx, hy)
  const hair = d.tone
  if (d.hair === 'pony') {
    const sway = frame % 2
    R(hair[0], -4, 2 + sway, 5, 3)
    R(hair[1], -6, 4 + sway, 4, 6)
    R(hair[0], -6, 8 + sway, 3, 4)
    if (d.band) (R(pink[1], -5, 5 + sway, 1, 5), R(d.band[1], -3, 4 + sway, 2, 2))
  }
  if (d.hair === 'long') (R(hair[0], -2, 1, 6, 17), R(hair[1], -1, 2, 3, 15))
  if (d.hair === 'dreads')
    for (let i = 0; i < 4; i++)
      (R(hair[i % 2], -3 + i * 2, 5, 2, 12 - i), R(i % 2 ? '#fdcf6b' : '#ff3b4e', -3 + i * 2, 13 - i, 2, 1))
  if (d.hair === 'bun') (R(hair[1], -2, -5, 6, 6), R(hair[2], 0, -4, 2, 1))
  R(skin[1], 1, 0, 12, 13)
  R(skin[1], 0, 2, 14, 9)
  R(skin[2], 6, 1, 6, 4)
  R(skin[2], 12, 3, 1, 5)
  R(skin[0], 0, 9, 2, 2)
  R(skin[0], 1, 11, 4, 2)
  R(skin[0], 5, 12, 6, 1)
  if (back) {
    R(skin[0], 0, 5, 1, 4)
    R(skin[0], 13, 5, 1, 4)
    R(skin[0], 3, 10, 8, 4)
    R(hair[1], 1, -1, 12, 11)
    R(hair[1], 0, 1, 14, 5)
    R(hair[0], 1, 7, 12, 3)
    R(hair[2], 8, 1, 3, 2)
    if (d.hair === 'long') (R(hair[1], 0, 5, 14, 11), R(hair[0], 0, 13, 14, 3), R(hair[2], 8, 5, 1, 7))
    if (d.hair === 'pony') (R(hair[1], 4, 4, 5, 13), R(hair[2], 5, 5, 1, 9), R(d.shirt[2], 4, 5, 5, 1))
    if (d.hair === 'bun') (R(hair[1], 4, -5, 7, 6), R(hair[2], 6, -4, 3, 1))
  } else {
    // Ear and eyes
    R(skin[0], 1, 6, 2, 3)
    R(skin[1], 2, 7)
    if (d.shades) {
      R(line, 4, 5, 10, 1)
      R(line, 5, 6, 4, 3)
      R(line, 10, 6, 4, 3)
      ;(R('#4f8fd6', 6, 6), R('#4f8fd6', 11, 6))
    } else if (d.dead) {
      R(line, 5, 5, 4, 4)
      R(line, 10, 5, 4, 4)
      R('#fff0a8', 6, 6, 2, 2)
      R('#fff0a8', 11, 6, 2, 2)
      R('#ff3b4e', 7, 7)
      R('#ff3b4e', 12, 7)
      R(line, 7, 10, 6, 2 + (frame % 2))
      R('#fffbe6', 8, 10)
      R('#fffbe6', 11, 10)
      R(skin[0], 3, 3, 2, 1)
    } else {
      for (const x of [6, 11]) {
        R('#fffbe6', x, 6, 2, 3)
        R(line, x + 1, 6, 1, 3)
      }
      R(hair[0], 5, d.angry ? 4 : 5, 3, 1)
      if (d.angry) (R(hair[0], 7, 5, 2, 1), R(hair[0], 11, 5, 1, 1))
      R(hair[0], 11, d.angry ? 4 : 5, 3, 1)
      R(skin[2], 9, 8, 2, 1)
      if (!d.beard) R(d.angry ? line : '#96343b', 8, 11, 4, 1)
    }
    if (d.beard) {
      const b = d.beard
      R(b[1], 1, 8, 3, 4)
      R(b[1], 2, 10, 12, 3)
      R(b[0], 3, 12, 9, 2)
      R(b[1], 7, 9, 6, 1)
      R(d.dead ? line : skin[0], 8, 10, 4, 1)
      R(b[2], 12, 10, 1, 1)
    }
    if (d.goatee) (R(d.goatee[0], 7, 9, 6, 1), R('#fffbe6', 8, 10, 4, 1), R(d.goatee[0], 9, 12, 3, 2))
    if (d.moustache) (R(d.moustache[2], 4, 9, 11, 2), R(d.moustache[0], 4, 10, 11, 1))
    // Hair
    const cap = () => {
      R(hair[1], 1, -2, 12, 4)
      R(hair[1], 0, 0, 4, 6)
      R(hair[0], 0, 4, 2, 4)
      R(hair[2], 6, -1, 5, 1)
    }
    if (['short', 'bun', 'pony', 'long', 'quiff', 'spikes', 'curly', 'mop'].includes(d.hair)) cap()
    if (d.hair === 'quiff') (R(hair[1], 5, -4, 9, 5), R(hair[2], 7, -3, 5, 1), R(hair[0], 12, 0, 3, 1))
    if (d.hair === 'spikes')
      for (const [i, h] of [3, 5, 6, 5, 3].entries()) R(hair[i % 2], 1 + i * 2.5, -1 - h, 2, h + 1)
    if (d.hair === 'curly' || d.hair === 'mop') {
      const m = d.hair === 'mop'
      for (let i = 0; i < 6; i++) {
        R(hair[1], -1 + i * 2.5, (i % 2 ? -4 : -3) - (m ? 1 : 0), 3, 4)
        R(hair[2], i * 2.5, (i % 2 ? -4 : -3) - (m ? 1 : 0), 1, 1)
      }
      R(hair[0], -1, 0, 3, m ? 9 : 5)
      if (m) (R(hair[1], -2, 2, 2, 6), R(hair[1], 12, -1, 3, 5), R(hair[0], 3, 1, 9, 2))
    }
    if (d.hair === 'sides') (R(hair[1], -1, 3, 3, 6), R(hair[0], -1, 7, 2, 3))
    if (d.hair === 'long') (R(hair[1], 0, 2, 3, 13), R(hair[1], 13, 2, 2, 11), R(hair[2], 1, 4, 1, 7))
    if (d.band) (R(d.band[1], 0, 1, 14, 2), R(d.band[2], 5, 1, 6, 1))
    if (d.visor) (R(line, 3, -2, 11, 2), R('#4f8fd6', 5, -2, 2, 1), R('#4f8fd6', 10, -2, 2, 1))
    if (d.hair === 'none') (R(skin[2], 5, 0, 5, 1), R('#fffbe6', 9, 1, 2, 1))
  }
  if (d.hat === 'bucket') {
    R('#fdcf6b', 1, -5, 12, 7)
    R('#fff0a8', 4, -5, 7, 2)
    R('#f5a34a', 1, -2, 2, 3)
    R('#ec5a8f', 1, -1, 12, 2)
    R('#fdcf6b', -3, 1, 20, 2)
    R('#e27540', -3, 2, 20, 1)
  }
  if (d.hat === 'rasta') {
    R('#26694a', -2, -5, 14, 6)
    R('#479450', 0, -6, 11, 4)
    R('#86bf5a', 3, -6, 4, 1)
    R('#fdcf6b', -1, 0, 14, 1)
    R('#ff3b4e', 0, 1, 14, 2)
  }
  if (d.hat === 'cap') {
    R(d.cap[1], 0, -3, 13, 5)
    R(d.cap[1], 2, -4, 9, 1)
    R(d.cap[2], 6, -3, 4, 1)
    R(d.cap[0], back ? 0 : 5, 2, back ? 13 : 13, 1)
  }
  if (d.hat === 'peak') {
    R('#1d2f63', -2, -6, 17, 5)
    R('#2c56a0', 0, -6, 13, 2)
    R('#ff3b4e', 0, -1, 14, 2)
    R('#fdcf6b', 8, -4, 3, 3)
    R(line, 5, 1, 12, 2)
  }
  g.restore()

  // Arms. The dead reach forwards, the living swing them or carry something.
  const sleeve = d.sleeveless ? skin : d.shirt
  if (back) {
    R(sleeve[0], x0 - 2, 22, 2, 5)
    R(sleeve[0], x0 + bw, 22, 2, 5)
    // The back of the chair
    R('#0e3a55', 9, 25, 16, 8)
    R('#146a82', 9, 25, 16, 2)
    R('#1fa5a5', 10, 25, 14, 1)
  } else if (pose === 'toast') {
    ;(R(sleeve[1], 21, 20, 4, 3),
      R(skin[1], 24, 16, 3, 5),
      R('#26694a', 25, 9, 3, 7),
      R('#479450', 26, 9, 1, 6),
      R('#fdcf6b', 25, 12, 3, 2))
  } else if (pose === 'panic') {
    for (const x of [8, 23]) (R(sleeve[1], x, 17, 3, 5), R(skin[1], x, 10 + ((frame + (x > 9)) % 2), 3, 7))
  } else if (d.instrument === 'drums') {
    for (const side of [-1, 1]) {
      const arm = side < 0 ? 8 : 23
      const high = frame < 2 === side < 0
      const beat = high ? 16 : 23
      R(skin[0], arm, 20, 4, 5)
      R(skin[1], arm, beat, 3, 24 - beat)
      R(skin[2], arm - 1, beat, 4, 3)
      for (let j = 1; j <= 9; j++)
        R(gold[2], arm + 1 + side * Math.floor(j * 0.5), beat + (high ? -j : Math.floor(j * 0.3)), 1, 2)
    }
  } else if (d.instrument) {
    const bass = d.instrument === 'bass',
      body = bass ? orange : cyan
    // Strap, forearm, double cutaway, frets, pickguard and strumming hand.
    for (let i = 0; i < 8; i++) R(grey[0], 13 + Math.floor(i * 0.55), 20 + i, 2, 1)
    R(skin[1], 9, 22, 4, 5)
    R(body[0], 8, 26, 10, 6)
    R(body[1], 7, 26, 10, 4)
    R(body[2], 9, 25, 5, 2)
    R(body[1], 16, 24, 4, 7)
    R(body[0], 16, 29, 4, 2)
    R(white[2], 13, 26, 6, 3)
    R(line, 15, 26, 2, 3)
    for (let j = 0; j < 13; j++) {
      const y = 25 - Math.floor(j * (bass ? 0.64 : 0.44))
      R(khaki[0], 18 + j, y, 1, 3)
      R(j % 3 ? khaki[2] : gold[2], 18 + j, y, 1, 1)
    }
    const neck = bass ? 17 : 20
    R(body[1], 29, neck, 4, 3)
    R(white[1], 31, neck - 1, 1, 5)
    R(skin[0], 21, 22, 3, 4)
    R(skin[2], 22 + Number(frame > 1), neck + 3, 3, 4)
    R(skin[2], 10, 23 + (frame % 2), 3, 4)
    R(skin[1], 11, 25 + (frame % 2) * 2, 4, 2)
  } else if (d.dead && !d.guitar) {
    const sway = frame % 2
    ;(R(sleeve[0], 19, 21 - sway, 5, 3), R(skin[0], 24, 21 - sway, 7, 3))
    ;(R(sleeve[1], 12, 23 + sway, 5, 4), R(skin[1], 17, 23 + sway, 9, 3), R(skin[2], 20, 23 + sway, 5, 1))
    ;(R(skin[2], 26, 22 + sway, 2, 2), R(skin[1], 26, 25 + sway, 2, 1))
    if (d.band2) (R(d.band2, 23, 23 + sway, 1, 3), R('#ec5a8f', 21, 23 + sway, 1, 3))
    if (d.mug) {
      ;(R('#f5a34a', 27, 18 + sway, 5, 7),
        R('#fdcf6b', 28, 20 + sway, 2, 5),
        R('#fffbe6', 27, 17 + sway, 5, 2),
        R('#fffbe6', 32, 20 + sway, 1, 3))
    }
    if (d.buttons) (R('#c6d3e3', 28, 23 + sway, 5, 1), R('#c6d3e3', 28, 25 + sway, 5, 1))
  } else if (d.guitar) {
    ;(R('#96343b', 9, 24, 9, 6),
      R('#e27540', 10, 24, 7, 4),
      R(line, 13, 26, 2, 2),
      R('#84564b', 17, 23, 5, 2),
      R('#84564b', 21, 21, 6, 2),
      R('#3a2432', 27, 19, 3, 3))
    ;(R(skin[1], 13 + (frame % 2), 23, 4, 3), R(skin[1], 22, 21, 3, 3))
  } else {
    const swing = stride * 2
    if (!d.hold) (R(sleeve[0], 21 - swing, 22, 3, 4), R(skin[0], 21 - swing, 26, 3, 2))
    if (d.hold && !sit) {
      ;(R(sleeve[1], 12, 22, 5, 3), R(skin[1], 16, 24, 6, 3))
      held(R, d.hold)
    } else
      (R(sleeve[1], 12 + swing, 22, 3, 4),
        R(sleeve[0], 12 + swing, 25, 3, 1),
        R(skin[1], 12 + swing, 26, 3, 2))
  }
  g.restore()
  if (d.instrument === 'drums') {
    g.clearRect(0, 26, W, H)
    R(grey[0], 6, 25, 22, 3)
    R(red[0], 7, 25, 9, 3)
    R(red[0], 18, 25, 9, 3)
    R(white[1], 7, 24, 9, 1)
    R(white[1], 18, 24, 9, 1)
  }
  return outline(c)
}
function held(R, what) {
  if (what === 'pad')
    (R(line, 20, 22, 9, 5),
      R('#3a3c73', 21, 22, 7, 3),
      R('#5fe0c6', 22, 23),
      R('#ff3b4e', 26, 23),
      R(line, 28, 26, 2, 2))
  if (what === 'ball')
    (R('#c6d3e3', 21, 22, 7, 7),
      R('#fffbe6', 22, 22, 5, 5),
      R(line, 24, 24, 2, 2),
      R(line, 21, 25),
      R(line, 27, 23))
  if (what === 'harpoon')
    (R('#c6d3e3', 24, 9, 1, 24), R('#fffbe6', 23, 8, 3, 2), R('#c6d3e3', 26, 10), R('#c6d3e3', 22, 10))
  if (what === 'brick')
    (R('#ff3b4e', 21, 23, 8, 5),
      R('#ff9db0', 22, 22, 2, 1),
      R('#ff9db0', 26, 22, 2, 1),
      R('#96343b', 21, 27, 8, 1))
  if (what === 'pizza')
    (R('#e27540', 21, 22, 9, 2),
      R('#fdcf6b', 22, 23, 7, 3),
      R('#ff3b4e', 24, 23, 2, 2),
      R('#fdcf6b', 24, 26, 3, 2))
  if (what === 'orange') (R('#e27540', 22, 22, 6, 6), R('#f5a34a', 23, 22, 4, 4), R('#479450', 25, 20, 2, 2))
  if (what === 'horn') {
    ;(R('#ff3b4e', 18, 21, 4, 5),
      R('#fffbe6', 22, 20, 3, 7),
      R('#c6d3e3', 25, 18, 3, 11),
      R('#ff3b4e', 28, 17, 2, 13),
      R('#96343b', 28, 26, 2, 4))
    R(line, 20, 26, 2, 3)
  }
}
function outline(c, tone = line) {
  const g = c.getContext('2d')
  const img = g.getImageData(0, 0, W, H),
    a = img.data
  g.resetTransform()
  const solid = Array.from({ length: W * H }, (_, i) => a[i * 4 + 3] > 0)
  g.fillStyle = tone
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x
      if (solid[i]) continue
      if (
        (x && solid[i - 1]) ||
        (x < W - 1 && solid[i + 1]) ||
        (y && solid[i - W]) ||
        (y < H - 1 && solid[i + W])
      )
        g.fillRect(x, y, 1, 1)
    }
  return c
}

// Three exposures of each drawing: under a lamp, in the half-light and in the dark.
const shades = new Map()
function shade(hex, level) {
  const key = hex + level
  if (!shades.has(key)) {
    const [r, g, b] = bytes(hex).map((v) => v / 255)
    const k = level === 1 ? [0.74, 0.7, 0.92] : [0.4, 0.42, 0.78]
    shades.set(key, bytes(nearest(r * k[0], g * k[1], b * k[2])))
  }
  return shades.get(key)
}
export const hot = new Set(['#fff0a8', '#ff3b4e'])
function dim(c, level, eyes) {
  const out = document.createElement('canvas')
  out.width = c.width
  out.height = c.height
  const g = out.getContext('2d')
  const img = c.getContext('2d').getImageData(0, 0, c.width, c.height),
    a = img.data
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue
    const hex = '#' + [a[i], a[i + 1], a[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')
    const y = Math.floor(i / 4 / c.width),
      x = (i / 4) % c.width
    // The eyes of the dead keep shining.
    if (eyes && hot.has(hex) && x > 14 && x < 24 && y > 16 && y < 23) continue
    a.set(shade(hex, level), i)
  }
  g.putImageData(img, 0, 0)
  return out
}
// Doubles a drawing keeping its corners round (EPX), for the Inspector and the title.
const doubled = new Map()
export function twice(c) {
  if (doubled.has(c)) return doubled.get(c)
  const g = c.getContext('2d'),
    a = new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer)
  const out = document.createElement('canvas')
  out.width = c.width * 2
  out.height = c.height * 2
  const o = out.getContext('2d'),
    img = o.createImageData(out.width, out.height),
    b = new Uint32Array(img.data.buffer)
  const at = (x, y) => (x < 0 || y < 0 || x >= c.width || y >= c.height ? 0 : a[y * c.width + x])
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const p = at(x, y),
        u = at(x, y - 1),
        r = at(x + 1, y),
        l = at(x - 1, y),
        d = at(x, y + 1)
      const i = y * 2 * out.width + x * 2
      b[i] = l === u && l !== d && u !== r ? u : p
      b[i + 1] = u === r && u !== l && r !== d ? r : p
      b[i + out.width] = d === l && d !== r && l !== u ? l : p
      b[i + out.width + 1] = r === d && r !== u && d !== l ? d : p
    }
  o.putImageData(img, 0, 0)
  doubled.set(c, out)
  return out
}
export const undead = (kind) => kind in horde
const cache = new Map()
export function pixelSprite(kind, frame = 0, level = 0, pose = '') {
  const key = [kind, frame, level, pose].join()
  if (!cache.has(key)) {
    let c
    if (level) c = dim(pixelSprite(kind, frame, 0, pose), level, kind in horde && kind !== 'boss')
    else {
      c = draw(kind, frame, pose)
      if (kind === 'boss') c = twice(c)
    }
    cache.set(key, c)
  }
  return cache.get(key)
}

// Objects drawn as text. One letter per ink.
const code = {
  k: line,
  w: '#fffbe6',
  g: '#c6d3e3',
  s: '#6f7fb0',
  y: '#fdcf6b',
  Y: '#fff0a8',
  o: '#f5a34a',
  O: '#e27540',
  r: '#ff3b4e',
  R: '#96343b',
  p: '#ec5a8f',
  P: '#7d2a76',
  c: '#5fe0c6',
  C: '#1fa5a5',
  D: '#146a82',
  v: '#479450',
  V: '#86bf5a',
  b: '#241f4a',
  B: '#3a3c73',
}
const art = {
  band: ['.kkkkk.', 'kccCCDk', 'kckkkDk', 'kCk.kCk', 'kCkkkpk', 'kDCCpwk', '.kkkkk.'],
  band2: ['..kkk..', '.kcCDk.', '.kckDk.', '.kCkCk.', '.kCkpk.', '.kDpwk.', '..kkk..'],
  star: [
    '......k......',
    '.....kyk.....',
    '.....kYk.....',
    '....kyYyk....',
    'kkkkkyYykkkkk',
    'kyyyyYYYyyyok',
    '.kyyYYYYyyok.',
    '..kyyYYyyok..',
    '..kyyyyyyok..',
    '.kyyyokyyyok.',
    '.kyookkkooyk.',
    'kookk...kkook',
    'kk.........kk',
  ],
  ball: ['.kkkkk.', 'kwwwggk', 'kwkkwgk', 'kwkkwkk', 'kkwwwgk', 'kgwkggk', '.kkkkk.'],
  ball2: ['.kkkkk.', 'kwwkwgk', 'kkwwwgk', 'kwwkkgk', 'kwwkkgk', 'kgkwggk', '.kkkkk.'],
  cube: ['kkkkkk', 'kwccck', 'kcccCk', 'kcccCk', 'kCCCDk', 'kkkkkk'],
  bolt: ['kkkkkkk..', 'kOoyyYYk.', 'kOoyYwwwk', 'kOoyyYYk.', 'kkkkkkk..'],
  brick: ['.kk..kk..', 'kppkkppkk', 'krrrrrrrk', 'krrrrrrRk', 'kRRRRRRRk', 'kkkkkkkkk'],
  pizza: [
    '..kkkkkk..',
    '.kOooooOk.',
    'kOyyryyyOk',
    'koyrrYyyok',
    'koyyYyrrok',
    'kOyryyyyOk',
    '.kOooooOk.',
    '..kkkkkk..',
  ],
  pizza2: [
    '..kkkkkk..',
    '.kOooooOk.',
    'kOyyyyryOk',
    'koyYyrryok',
    'koyryyYyok',
    'kOyrryyyOk',
    '.kOooooOk.',
    '..kkkkkk..',
  ],
  orange: ['..kvk..', '.kovok.', 'koyoook', 'kyooook', 'kooooOk', '.kOOOk.', '..kkk..'],
  mug: ['kkkkkk..', 'kwwwwkkk', 'kyyoyk.k', 'koyoyk.k', 'koyoykkk', 'kooOok..', 'kkkkkk..'],
  mug2: ['.kkkkkk.', 'kooooowk', 'kyyyyywk', 'koooyowk', '.kkkkkk.', '..k..k..', '..kkkk..'],
  vinyl: [
    '...kkkkkkk...',
    '.kkBBbbbbbkk.',
    '.kBbbbbbbbbk.',
    'kBbbbbbbbbbbk',
    'kbbbbpppbbbbk',
    'kbbbppwppbbbk',
    'kbbbbpppbbbbk',
    'kbbbbbbbbbbBk',
    '.kbbbbbbbbBk.',
    '.kkbbbbbBBkk.',
    '...kkkkkkk...',
  ],
  pigeon: ['..kk....', '.kDDk...', 'kosDkkk.', '.ksssssk', '..kssgk.', '...kkk..', '...o.o..'],
  fly: ['kk....kk', 'kgk..kgk', '.kgkkgk.', '..kssk..', '.kossk..', '..kkk...'],
  fly2: ['..kkkk..', '.kossk..', 'kgkssgkk', 'kgk.kgk.', 'kk...kk.'],
}
const drawn = new Map()
export function item(name) {
  if (!drawn.has(name)) {
    const rows = art[name],
      c = document.createElement('canvas')
    c.width = rows[0].length
    c.height = rows.length
    const g = c.getContext('2d')
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (!code[ch]) return
        g.fillStyle = code[ch]
        g.fillRect(x, y, 1, 1)
      }),
    )
    drawn.set(name, c)
  }
  return drawn.get(name)
}
