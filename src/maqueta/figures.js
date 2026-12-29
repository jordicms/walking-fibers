import * as T from 'three'
import { Clay } from './clay.js'
import { crew } from '../crew.js'

// Toy figures 2.5 m tall, facing +Z, feet on the ground. The head takes 45 % of the height
// because the camera looks at them from above.
const skin = '#f2b48a',
  black = '#2c2733',
  white = '#fbf5ea',
  shoe = '#f6efe2'
const green = '#9bc98a',
  mint = '#86cfae',
  sage = '#b3c67d'

const headY = 1.72
function face(c, tone, { zombie = false, brow = black, angry = false, smile = true, glasses } = {}) {
  c.ball(tone, 0, headY, 0, 0.6, 0.57, 0.56)
  for (const s of [-1, 1]) c.ball(tone, s * 0.59, headY - 0.05, 0, 0.11, 0.14, 0.1)
  if (glasses) {
    for (const s of [-1, 1])
      c.ball(glasses, s * 0.23, headY + 0.02, 0.5, 0.2, 0.16, 0.09, [0, s * 0.33, 0]).ball(
        '#ffffff',
        s * 0.23 - 0.06,
        headY + 0.09,
        0.575,
        0.035,
        0.03,
        0.02,
      )
    c.tube(glasses, [-0.12, headY + 0.03, 0.56], [0.12, headY + 0.03, 0.56], 0.028)
    for (const s of [-1, 1]) c.tube(glasses, [s * 0.4, headY + 0.03, 0.42], [s * 0.6, headY, 0.02], 0.028)
  } else if (zombie) {
    for (const s of [-1, 1]) {
      const r = s > 0 ? 0.17 : 0.13
      c.ball('#5f7d5c', s * 0.22, headY + 0.02, 0.47, r + 0.035, r + 0.035, 0.07)
      c.ball('#fff7d8', s * 0.22, headY + 0.02, 0.49, r, r, 0.09)
      c.ball('#c8342f', s * 0.2, headY + 0.01, 0.57, 0.05)
    }
  } else {
    for (const s of [-1, 1]) {
      c.ball(black, s * 0.21, headY + 0.01, 0.525, 0.068, 0.1, 0.045)
      c.ball('#ffffff', s * 0.21 + 0.025, headY + 0.05, 0.565, 0.025)
      const tilt = angry ? 0.05 : -0.03
      c.tube(brow, [s * 0.11, headY + 0.17 - tilt, 0.55], [s * 0.33, headY + 0.19 + tilt, 0.47], 0.036)
    }
  }
  if (zombie) {
    c.ball('#3a2430', 0.02, headY - 0.27, 0.46, 0.19, 0.12, 0.09)
    c.ball(white, -0.06, headY - 0.2, 0.53, 0.045, 0.045, 0.03).ball(
      white,
      0.1,
      headY - 0.32,
      0.5,
      0.045,
      0.045,
      0.03,
    )
  } else {
    c.ball(tone, 0, headY - 0.09, 0.57, 0.085, 0.075, 0.08)
    if (smile) c.ball(white, 0.02, headY - 0.245, 0.5, 0.13, 0.05, 0.05)
  }
}
const moustache = (c, tone) => {
  for (const s of [-1, 1]) c.ball(tone, s * 0.09, headY - 0.17, 0.55, 0.12, 0.05, 0.05, [0, 0, -s * 0.25])
}
const beard = (c, tone, grey) => {
  c.ball(tone, 0, headY - 0.23, 0.045, 0.575, 0.4, 0.545)
  c.ball(grey ?? tone, 0, headY - 0.42, 0.33, 0.22, 0.17, 0.2)
  moustache(c, tone)
}
const crop = (c, tone, height = 0.13) => {
  c.ball(tone, 0, headY + height, -0.09, 0.625, 0.54, 0.575)
}
const curls = (c, tone, size = 0.2, volume = 1) => {
  crop(c, tone)
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = 0.52 * Math.sqrt((i + 0.6) / 15) * volume
    const y = Math.sqrt(Math.max(0, 0.42 - r * r * 0.9))
    c.ball(tone, Math.cos(a) * r * 1.06, headY + 0.14 + y * 0.84, Math.sin(a) * r - 0.05, size)
  }
}

function legs(c, trousers, foot, bare) {
  for (const [name, s] of [
    ['legL', 1],
    ['legR', -1],
  ]) {
    c.part(name, [s * 0.18, 0.66, 0])
    c.tube(trousers, [s * 0.18, 0.6, 0], [s * 0.18, bare ? 0.42 : 0.16, 0], 0.18, bare ? 0.18 : 0.15)
    if (bare) c.tube(bare, [s * 0.18, 0.42, 0], [s * 0.18, 0.14, 0], 0.115)
    c.ball(foot, s * 0.18, 0.1, 0.07, 0.15, 0.11, 0.24)
  }
}
// The arms hang from the shoulder and the animation raises them.
function arms(c, sleeve, hand, long, hold) {
  for (const [name, s] of [
    ['armL', 1],
    ['armR', -1],
  ]) {
    const x = s * 0.42
    c.part(name, [x, 1.13, 0])
    c.tube(sleeve, [x, 1.1, 0], [x + s * 0.09, long ? 0.72 : 0.93, 0], 0.135, 0.125)
    c.tube(hand, [x + s * 0.06, 0.93, 0], [x + s * 0.13, 0.66, 0], 0.09)
    c.ball(hand, x + s * 0.14, 0.62, 0.01, 0.13)
    if (s < 0 && hold) hold(c, x + s * 0.14, 0.62)
  }
}
const torso = (c, tone, sx = 1, sz = 0.8) => {
  c.part('body', [0, 0.6, 0])
  c.lathe(
    tone,
    [
      [0, 0.5],
      [0.34, 0.52],
      [0.42, 0.66],
      [0.41, 0.9],
      [0.34, 1.14],
      [0.2, 1.26],
      [0, 1.28],
    ],
    sx,
    sz,
  )
}
const belt = (c, tone, y, r, h = 0.09, sx = 1, sz = 0.8) =>
  c.lathe(
    tone,
    [
      [r, y],
      [r + 0.02, y + h / 2],
      [r, y + h],
    ],
    sx,
    sz,
  )
const stripes = (c, tone, xs) => {
  for (const x of xs) {
    for (const s of [-1, 1]) {
      const z = (y, r) => s * 0.8 * Math.sqrt(Math.max(0.001, r * r - x * x))
      c.tube(tone, [x, 0.62, z(0, 0.42)], [x, 0.94, z(0, 0.41)], 0.05)
      c.tube(tone, [x, 0.94, z(0, 0.41)], [x * 0.9, 1.13, z(0, 0.35)], 0.05)
    }
  }
}
const flowers = (c, tone, core) => {
  for (const [a, y] of [
    [0.4, 0.72],
    [1.5, 0.98],
    [2.5, 0.7],
    [3.4, 1],
    [4.3, 0.72],
    [5.3, 0.97],
  ]) {
    const x = Math.cos(a) * 0.415,
      z = Math.sin(a) * 0.335
    c.ball(tone, x, y, z, 0.1, 0.1, 0.075).ball(core, x * 1.13, y, z * 1.16, 0.045)
  }
}
const brim = (c, tone, y, r, tilt = 0) => c.ball(tone, 0, y, 0, r, 0.055, r * 0.96, [tilt, 0, 0])

const people = {
  // The one in the grey shirt. A remote control with a red button.
  tu(c) {
    legs(c, '#4c5f86', shoe)
    torso(c, '#8b8f9e')
    c.ball(white, 0, 1.17, 0.17, 0.15, 0.1, 0.1).box('#74788a', 0, 0.9, 0.335, 0.05, 0.42, 0.02)
    c.part('head', [0, 1.25, 0])
    face(c, skin, { brow: '#4a332b' })
    curls(c, '#5a3d30', 0.17, 0.95)
    beard(c, '#6a4836')
    arms(c, '#8b8f9e', skin, false, (c, x, y) => {
      c.box(black, x, y - 0.04, 0.14, 0.42, 0.13, 0.24).ball('#36d1b7', x - 0.11, y + 0.03, 0.14, 0.05)
      c.ball('#ff5a4f', x + 0.11, y + 0.03, 0.14, 0.05).tube(
        '#dfe3ea',
        [x, y, 0.24],
        [x + 0.03, y + 0.02, 0.44],
        0.02,
      )
    })
  },
  fede(c) {
    legs(c, '#24325c', '#2b3a68', skin)
    torso(c, '#263463')
    stripes(c, '#dc3644', [-0.24, 0, 0.24])
    c.part('head', [0, 1.25, 0])
    face(c, skin, { brow: '#3a2824' })
    crop(c, '#3f2b26', 0.15)
    c.ball('#3f2b26', 0.05, headY + 0.45, 0.28, 0.34, 0.16, 0.24, [0, 0, -0.15])
    moustache(c, '#3f2b26')
    c.ball('#3f2b26', 0, headY - 0.41, 0.43, 0.13, 0.11, 0.09)
    arms(c, '#dc3644', skin)
  },
  david(c) {
    legs(c, '#3a4a63', '#ff6b4a')
    torso(c, white)
    c.part('head', [0, 1.25, 0])
    face(c, skin, { brow: '#5a4338' })
    c.ball('#6d4f3e', 0, headY + 0.13, -0.15, 0.615, 0.53, 0.52)
    beard(c, '#8c7768', '#d8d2c8')
    arms(c, white, skin)
  },
  rafa(c) {
    legs(c, '#4b5166', shoe)
    torso(c, '#33303d')
    c.part('head', [0, 1.25, 0])
    face(c, '#f0ae84', { brow: '#4a332b', angry: true })
    c.ball('#ffdcbd', -0.17, headY + 0.45, 0.27, 0.12, 0.06, 0.09, [0.5, 0, 0.3])
    arms(c, '#33303d', skin)
  },
  nico(c) {
    legs(c, '#2f7fa3', '#f1c15c', skin)
    torso(c, white, 1.1)
    c.part('head', [0, 1.25, 0])
    face(c, '#eba67a', { brow: '#3a2824' })
    c.ball('#3a2824', 0, headY + 0.13, -0.12, 0.61, 0.52, 0.53)
    for (let i = -2; i <= 2; i++)
      c.tube(
        '#3a2824',
        [i * 0.14, headY + 0.42, 0.18],
        [i * 0.17, headY + 0.72 - Math.abs(i) * 0.05, 0.26],
        0.1,
        0.03,
      )
    arms(c, '#eba67a', '#eba67a', false, (c, x, y) => {
      c.tube('#c9d3d8', [x, y - 0.35, 0.05], [x, y + 0.9, 0.05], 0.03)
      c.tube('#c9d3d8', [x, y + 0.9, 0.05], [x + 0.13, y + 0.7, 0.05], 0.025)
    })
  },
  migue(c) {
    legs(c, '#33303d', white, skin)
    torso(c, white)
    stripes(c, '#33303d', [-0.24, 0, 0.24])
    c.part('head', [0, 1.25, 0])
    face(c, skin, { brow: '#2f2524' })
    curls(c, '#372a29', 0.18)
    beard(c, '#54423b')
    arms(c, '#33303d', skin, false, (c, x, y) => {
      c.box('#e2483d', x, y, 0.16, 0.3, 0.2, 0.24)
      for (const u of [-0.08, 0.08]) c.tube('#e2483d', [x + u, y + 0.1, 0.16], [x + u, y + 0.15, 0.16], 0.05)
    })
  },
  javier(c) {
    legs(c, '#4b5a7c', shoe)
    torso(c, '#33303d')
    c.part('head', [0, 1.25, 0])
    face(c, skin, { glasses: '#26222c' })
    curls(c, '#3d2c29', 0.25, 1.18)
    for (const s of [-1, 1]) c.ball('#3d2c29', s * 0.56, headY + 0.08, -0.06, 0.2, 0.26, 0.24)
    arms(c, '#33303d', skin)
  },
  carlos(c) {
    legs(c, '#b89a72', '#5b463c')
    torso(c, '#38406e', 1.1, 0.9)
    c.ball('#2d3459', 0, 1.18, 0.15, 0.17, 0.09, 0.12)
    c.box('#ffd44a', 0.17, 0.98, 0.3, 0.1, 0.13, 0.05, [0, 0.4, 0.2])
    c.part('head', [0, 1.25, 0])
    face(c, skin, { brow: '#4a3730' })
    c.ball('#4e3a33', 0, headY + 0.15, -0.16, 0.61, 0.5, 0.5)
    beard(c, '#7c6a60', '#d6d0c6')
    arms(c, '#38406e', skin)
  },
  pepe(c) {
    legs(c, '#6d7d8b', '#6a4d38')
    torso(c, '#8a8a4c')
    c.part('head', [0, 1.25, 0])
    face(c, '#eeae82', { brow: '#6b4a33' })
    crop(c, '#7b5638', 0.15)
    c.ball('#7b5638', -0.08, headY + 0.46, 0.27, 0.3, 0.14, 0.22, [0, 0, 0.2])
    beard(c, '#86603f')
    for (const s of [-1, 1]) c.ball('#26222c', s * 0.19, headY + 0.5, 0.3, 0.17, 0.1, 0.1, [-0.6, s * 0.2, 0])
    arms(c, '#8a8a4c', skin, false, (c, x, y) => {
      c.ball('#ff962e', x, y - 0.02, 0.14, 0.17).ball('#4f9c4a', x + 0.03, y + 0.14, 0.14, 0.06, 0.03, 0.05)
    })
  },
  // Survival heroine. Ponytail, headband and megaphone.
  hero(c) {
    legs(c, '#e2483d', '#33303d')
    torso(c, '#3b3744')
    belt(c, '#27a18e', 0.6, 0.42)
    c.lathe(
      '#27a18e',
      [
        [0, 0.55],
        [0.27, 0.58],
        [0.31, 0.82],
        [0.24, 1.1],
        [0, 1.16],
      ],
      1,
      0.62,
    )
    c.now.list.at(-1).translate(0, 0, -0.36)
    c.part('head', [0, 1.25, 0])
    face(c, '#eeaa80', { brow: '#241f2b', angry: true, smile: false })
    crop(c, '#2b2533', 0.12)
    c.lathe(
      '#ec3e52',
      [
        [0.585, headY + 0.17],
        [0.625, headY + 0.24],
        [0.57, headY + 0.33],
      ],
      1.02,
      0.98,
    )
    for (let i = 0; i < 6; i++)
      c.ball(
        i === 3 ? '#ff4d8d' : '#2b2533',
        i % 2 ? 0.07 : -0.07,
        headY + 0.42 - i * i * 0.028,
        -0.62 - i * 0.12,
        0.23 - i * 0.022,
      )
    c.tube('#ec3e52', [0.05, headY + 0.23, -0.55], [0.32, headY + 0.05, -1.05], 0.06, 0.03)
    arms(c, '#eeaa80', '#eeaa80', false, (c, x, y) => {
      const m = (z) => [x, y + 0.02, z]
      c.tube('#e2483d', m(-0.02), m(0.2), 0.11)
      c.add(
        white,
        new T.CylinderGeometry(0.26, 0.1, 0.42, 16, 1, true),
        new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y + 0.02, 0.42),
      )
      c.ring('#e2483d', x, y + 0.02, 0.63, 0.26, 0.035, [0, 0, 0])
      c.ball(black, x, y + 0.02, 0.5, 0.15, 0.15, 0.03)
    })
  },
}

const horde = {
  // Bucket hat, heart glasses, tropical shirt and festival wristbands.
  fiber(c) {
    legs(c, '#4b80a8', shoe, green)
    torso(c, '#ff6a5b')
    flowers(c, '#ffe07a', '#ffffff')
    c.part('head', [0, 1.25, 0])
    face(c, green, { zombie: true })
    c.ball('#7d5134', 0, headY + 0.06, -0.12, 0.62, 0.5, 0.55)
    c.lathe(
      '#ffc93c',
      [
        [0.75, headY + 0.24],
        [0.77, headY + 0.28],
        [0.61, headY + 0.38],
        [0.5, headY + 0.66],
        [0.42, headY + 0.72],
        [0, headY + 0.74],
      ],
      1,
      1,
    )
    belt(c, '#ff4f81', headY + 0.38, 0.6, 0.13, 1, 1)
    arms(c, '#ff6a5b', green)
    for (const [i, tone] of ['#36c7c0', '#ff4f81'].entries()) {
      c.part('armL').ring(tone, 0.54, 0.76 + i * 0.07, 0, 0.1, 0.03)
    }
  },
  // Wool hat in three colours, dreadlocks and a tank top.
  roto(c) {
    legs(c, '#7d6a4b', '#6a4d38', mint)
    torso(c, '#ffc23a', 1.05)
    belt(c, '#2f9d63', 0.78, 0.425, 0.1, 1.05)
    belt(c, '#e2483d', 0.64, 0.43, 0.1, 1.05)
    c.part('head', [0, 1.25, 0])
    face(c, mint, { zombie: true })
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.98 + i * 0.13) + 0.02
      const x = Math.cos(a) * 0.6,
        z = Math.sin(a) * 0.55
      c.tube(
        '#4a342d',
        [x, headY + 0.12, z],
        [x * 1.22, headY - 0.62 + (i % 3) * 0.09, z * 1.24],
        0.095,
        0.07,
      )
      c.ball(i % 2 ? '#ffc23a' : '#e2483d', x * 1.19, headY - 0.45 + (i % 3) * 0.09, z * 1.2, 0.1, 0.05, 0.1)
    }
    c.ball('#2f9d63', 0, headY + 0.36, -0.16, 0.66, 0.46, 0.64)
    c.ring('#ffc23a', 0, headY + 0.32, -0.08, 0.6, 0.075, [Math.PI / 2 - 0.12, 0, 0])
    c.ring('#e2483d', 0, headY + 0.2, -0.05, 0.6, 0.075, [Math.PI / 2 - 0.12, 0, 0])
    arms(c, mint, mint)
  },
  // Rock dad from El Corb with his beer mug.
  corb(c) {
    legs(c, '#4d6390', '#33303d')
    torso(c, '#35313f', 1.16, 0.98)
    c.box('#ffd44a', 0, 0.98, 0.37, 0.09, 0.3, 0.05, [0, 0, 0.35]).box(
      '#ffd44a',
      0.05,
      0.84,
      0.4,
      0.09,
      0.26,
      0.05,
      [0, 0, 0.35],
    )
    c.part('head', [0, 1.25, 0])
    face(c, sage, { zombie: true })
    c.ball('#6d6470', 0, headY - 0.31, 0.06, 0.6, 0.36, 0.56).ball(
      '#8d8590',
      0,
      headY - 0.56,
      0.32,
      0.24,
      0.24,
      0.17,
    )
    c.ball('#3a2430', 0, headY - 0.26, 0.58, 0.15, 0.08, 0.06)
    for (const s of [-1, 1]) c.ball('#6d6470', s * 0.47, headY + 0.05, -0.2, 0.22, 0.32, 0.36)
    arms(c, '#35313f', sage, false, (c, x, y) => {
      c.tube('#ffb52e', [x, y - 0.1, 0.17], [x, y + 0.16, 0.17], 0.16, 0.16, false)
      c.ball(white, x, y + 0.18, 0.17, 0.18, 0.08, 0.18).ring(
        '#ffd98a',
        x - 0.19,
        y + 0.02,
        0.17,
        0.09,
        0.028,
        [0, 0, 0],
      )
    })
  },
  // Commuter dad. Checked shirt, moustache and a rolled ticket.
  tren(c) {
    legs(c, '#8a7a63', '#5b463c')
    torso(c, '#4aa3c4', 1.12, 0.95)
    belt(c, '#f5e9cf', 0.72, 0.425, 0.06, 1.12, 0.95)
    belt(c, '#f5e9cf', 0.92, 0.405, 0.06, 1.12, 0.95)
    c.box('#e2483d', 0, 0.98, 0.35, 0.12, 0.36, 0.05)
    c.part('head', [0, 1.25, 0])
    face(c, sage, { zombie: true })
    moustache(c, '#5b463c')
    for (const s of [-1, 1]) c.ball('#5b463c', s * 0.45, headY + 0.08, -0.16, 0.24, 0.3, 0.38)
    c.ball('#e2483d', 0, headY + 0.34, -0.03, 0.6, 0.32, 0.56).ball(
      '#c43830',
      0,
      headY + 0.3,
      0.52,
      0.36,
      0.05,
      0.28,
    )
    arms(c, '#4aa3c4', sage)
  },
  boss(c) {
    legs(c, '#2f3c66', '#26222c')
    torso(c, '#34457a', 1.22, 1.02)
    for (const y of [0.72, 0.9, 1.06]) c.ball('#ffd44a', 0, y, 0.42, 0.055)
    for (const s of [-1, 1]) c.box('#ffd44a', s * 0.36, 1.19, 0, 0.26, 0.05, 0.26, [0, 0, -s * 0.35])
    c.part('head', [0, 1.25, 0])
    face(c, sage, { zombie: true })
    c.ball('#d5d9df', 0, headY - 0.18, 0.53, 0.33, 0.09, 0.09)
    for (const s of [-1, 1])
      c.ball('#d5d9df', s * 0.34, headY - 0.14, 0.47, 0.13, 0.07, 0.07, [0, 0, s * 0.6])
    c.lathe(
      '#34457a',
      [
        [0.57, headY + 0.22],
        [0.58, headY + 0.38],
        [0.8, headY + 0.62],
        [0.74, headY + 0.7],
        [0, headY + 0.72],
      ],
      1,
      1,
    )
    belt(c, '#e2483d', headY + 0.24, 0.575, 0.11, 1, 1)
    c.ball('#ffd44a', 0, headY + 0.42, 0.62, 0.12, 0.12, 0.05).ball(
      '#26222c',
      0,
      headY + 0.2,
      0.5,
      0.42,
      0.05,
      0.26,
      [0.2, 0, 0],
    )
    arms(c, '#34457a', sage, true, (c, x, y) => {
      c.box('#dfe3ea', x, y, 0.2, 0.09, 0.07, 0.5, [0.18, 0, 0]).box(
        '#dfe3ea',
        x,
        y - 0.05,
        0.2,
        0.09,
        0.07,
        0.5,
        [-0.18, 0, 0],
      )
    })
  },
  // Parody of a rock singer coming back for one last encore.
  robe(c) {
    legs(c, '#2e2a36', '#26222c')
    torso(c, '#7b3040', 0.92, 0.75)
    c.part('head', [0, 1.25, 0])
    face(c, green, { zombie: true })
    crop(c, '#3c3036', 0.12)
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (0.93 + i * 0.114)
      c.tube(
        '#3c3036',
        [Math.cos(a) * 0.56, headY + 0.2, Math.sin(a) * 0.5],
        [Math.cos(a) * 0.72, headY - 0.75, Math.sin(a) * 0.64],
        0.15,
        0.1,
      )
    }
    c.part('body')
    c.ball('#ffc23a', 0.05, 0.72, 0.42, 0.3, 0.22, 0.08, [0, 0, 0.3]).tube(
      '#6a4d38',
      [0.2, 0.8, 0.44],
      [0.95, 1.2, 0.44],
      0.05,
    )
    arms(c, '#7b3040', green)
  },
}

const locals = [
  ['#ec5b62', '#4d3640', 'bun'],
  ['#4cc0b3', '#7f4a39', 'tail'],
  ['#ffb53d', '#3a2d35', 'long'],
  ['#55b393', '#d07f45', 'bun'],
  [white, '#3a2d35', 'tail'],
  ['#ad86d3', '#f0b35a', 'bun'],
  ['#ff8060', '#5b3a40', 'long'],
  ['#5a9fd2', '#9c5f3f', 'bun'],
  ['#ea5560', '#5b464c', 'beard'],
  ['#5dccb0', '#45303a', 'cap'],
  ['#a06482', '#cfb985', 'beard'],
  ['#62c7e8', '#45303a', 'cap'],
  ['#6257a3', '#8f6035', 'beard'],
  ['#62c9ab', '#5b3038', 'long'],
]
const kids = [
  ['#ff5a75', '#5a3a49', 'tail'],
  ['#62d0e4', '#80493a', 'cap'],
  ['#a894ff', '#33263a', 'bun'],
  ['#ffd23f', '#654638', 'cap'],
]
function local(c, [shirt, hair, style]) {
  legs(c, style === 'beard' || style === 'cap' ? '#5c6c93' : shirt, shoe, skin)
  torso(c, shirt)
  if (style === 'cap' || style === 'beard') belt(c, white, 0.82, 0.42, 0.08)
  c.part('head', [0, 1.25, 0])
  face(c, skin, { brow: hair })
  crop(c, hair)
  if (style === 'bun') c.ball(hair, 0, headY + 0.62, -0.28, 0.25)
  if (style === 'tail')
    c.ball(hair, 0, headY + 0.3, -0.62, 0.2).ball(hair, 0, headY + 0.08, -0.76, 0.19, 0.28, 0.17)
  if (style === 'long') c.ball(hair, 0, headY - 0.25, -0.24, 0.58, 0.62, 0.38)
  if (style === 'beard') beard(c, hair)
  if (style === 'cap')
    c.ball(shirt, 0, headY + 0.24, -0.03, 0.62, 0.42, 0.6).ball(
      shirt,
      0,
      headY + 0.27,
      0.56,
      0.34,
      0.05,
      0.28,
    )
  arms(c, shirt, skin)
}

export function figure(kind) {
  const c = new Clay()
  if (kind.startsWith('guest')) local(c, locals[Number(kind.slice(5))])
  else if (kind.startsWith('kid')) local(c, kids[Number(kind.slice(3))])
  else (people[kind] ?? horde[kind] ?? people.tu)(c)
  return c.bake()
}
export const undead = (kind) => kind in horde
export const cast = [...Object.keys(crew), 'hero', ...Object.keys(horde)]
