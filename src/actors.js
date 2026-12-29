import { crew } from './crew.js'
import { look } from './look.js'
// Original inked characters, drawn at multiple poses and cached at sprite resolution.
// Feet at (0,0). Arm, head, stride and hair have independent animation phases.
const ink = '#161528',
  hair = '#272138',
  pink = '#f21859',
  red = '#e32642',
  lemon = '#ffe24b',
  ivory = '#fff3ce'
const frames = new Map()
const neighbors = [
  ['#ee4f5c', '#49303c', 1],
  ['#49bead', '#783e32', 2],
  ['#f5aa18', '#312635', 4],
  ['#3da68c', '#ce7337', 1],
  ['#f7efdb', '#2c2230', 2],
  ['#ad6fd3', '#faa441', 1],
  ['#fd7154', '#542f37', 4],
  ['#5194cc', '#9c5231', 1],
  ['#ef414f', '#533b43', 0],
  ['#57c9aa', '#392333', 3],
  ['#965075', '#cab178', 0],
  ['#58c2e6', '#382339', 3],
  ['#534795', '#8b531f', 0],
  ['#5dc5a5', '#502331', 4],
]
const children = [
  ['#ff4266', '#4e293d', 2],
  ['#5ccde2', '#77382a', 3],
  ['#a38cfd', '#271b30', 1],
  ['#ffce35', '#57392f', 3],
]
function render(kind, phase, cafe = false) {
  const local = kind.startsWith('guest')
    ? neighbors[Number(kind.slice(5))]
    : kind.startsWith('kid')
      ? children[Number(kind.slice(3))]
      : null
  const atTable = cafe && phase === -1
  const hero = kind === 'hero',
    fiber = kind === 'fiber',
    roto = kind === 'roto',
    corb = kind === 'corb',
    boss = kind === 'boss'
  const skin = hero || crew[kind] || local ? '#ffbf82' : fiber ? '#92dfae' : roto ? '#86cba6' : '#b0d98e'
  const shade = hero ? '#db6755' : '#3e9182'
  const shirt = hero || boss ? hair : fiber ? '#ee4863' : roto ? '#f4af25' : corb ? '#499ab1' : '#fb8855'
  const canvas = document.createElement('canvas')
  canvas.width = 288
  canvas.height = 264
  const c = canvas.getContext('2d')
  c.scale(2, 2)
  c.translate(72, 129)
  c.lineCap = c.lineJoin = 'round'
  function paint(fill, stroke = ink, width = 3.5, p) {
    if (fill) {
      c.fillStyle = fill
      p ? c.fill(p) : c.fill()
    }
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      p ? c.stroke(p) : c.stroke()
    }
  }
  const path = (d, ...args) => paint(...[args[0], args[1], args[2], new Path2D(d)])
  function oval(x, y, w, h, ...style) {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    paint(...style)
  }
  function arm(x, y, dx, dy, color) {
    for (const [w, col] of [
      [15, ink],
      [9, color],
    ]) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + dx * 0.53, y + dy * 0.57)
      c.lineTo(x + dx, y + dy)
      c.lineWidth = w
      c.strokeStyle = col
      c.stroke()
    }
    oval(x + dx, y + dy, 6, 6, skin, ink, 2.8)
  }
  const moving = phase !== -1
  const step = moving ? Math.sin((phase * Math.PI) / 4) : 0
  function seatedLegs(color, shoe) {
    for (const x of [-10, 9]) {
      c.save()
      c.translate(x, 0)
      path('M-6 -30Q7 -32 13 -25L12 -7H2L1 -17Q-10 -18 -6 -30Z', color)
      path('M2 -13H12L19 -7 17 -4H1Z', shoe, ink, 3)
      c.restore()
    }
  }
  if (local) {
    const [colour, locks, style] = local
    if (style === 1 || style === 2) oval(-3, -70, 29, 30, locks)
    if (atTable) seatedLegs(skin, ivory)
    else
      for (const side of [-1, 1]) {
        c.save()
        c.translate(side * 8, -29)
        c.rotate(-side * (0.18 + step * 0.71))
        path('M-6 0H6L7 21H-6Z', skin)
        path('M-7 16H7L13 23L11 26H-7Z', ivory, ink, 3)
        c.restore()
      }
    c.translate(-3, -Math.abs(step) * 4)
    arm(9, -49, 14, 9 - 15 * step, skin)
    path('M-14 -53Q-1 -63 14 -53L19 -38L14 -37L18 -22L-18 -22L-14 -38L-21 -40Z', colour)
    path('M-16 -23L-14 -31L14 -35L18 -23Z', '#39204155', null)
    if (style === 0 || style === 3) path('M-13 -44L13 -42M-12 -37L14 -35', null, ivory, 3)
    else
      for (const [x, y] of [
        [-5, -46],
        [6, -41],
        [-3, -33],
        [10, -28],
      ])
        oval(x, y, 2, 2, ivory, null)
    if (style === 1) oval(-15, -101, 14, 13, locks)
    if (style === 2) path('M-12 -88Q-30 -117 -40 -88Q-42 -70 -50 -67Q-33 -60 -27 -78Z', locks)
    if (cafe === 'back') {
      oval(5, -77, 23, 24, skin)
      path('M-26 -80Q-25 -108 4 -104Q22 -104 26 -82L20 -84Q17 -62 12 -51L-9 -52Q-27 -58 -26 -80Z', locks)
      path('M-16 -87Q-11 -98 5 -96L0 -93L7 -92Q-10 -92 -16 -87Z', '#ffffff59', null)
      if (style === 4) path('M-25 -80Q-26 -57 -30 -42Q-10 -30 16 -45L15 -63', locks)
      oval(19, -72, 5, 6, skin, ink, 2)
      if (style === 3)
        path('M-25 -83Q-24 -111 3 -108Q18 -108 24 -90L35 -85L35 -81L22 -81Q-5 -90 -25 -83Z', colour)
      if (style === 2 || style === 1 || style === 4) oval(18, -67, 3, 3, lemon, ink, 1.8)
      path('M-25 -40Q-3 -47 23 -41L21 -11H-23Z', '#256672')
      path('M-21 -38Q0 -43 21 -38L19 -34Q0 -38 -20 -34Z', '#4ab5af', null)
      return canvas
    }
    c.save()
    c.translate(0, -77)
    c.rotate(0.05 * step)
    oval(0, 0, 24, 25, skin)
    path('M-20 1Q-32 -19 -15 -25Q19 -38 26 -6L14 -12L16 -6Q6 -8 2 -15Q-2 -6 -14 -6L-16 4Z', locks)
    oval(-21, 6, 5.6, 6, skin, ink, 2.4)
    if (style === 1 || style === 2) oval(-20, 11, 3.8, 4, lemon, ink, 1.8)
    if (style === 3) {
      path('M-25 -14Q-21 -36 2 -31Q19 -30 24 -14L36 -10L33 -7L12 -8L-24 -9Z', colour)
      path('M-22 -15Q-12 -20 22 -15', null, ivory, 3)
    }
    if (style === 0) path('M-24 -8L-13 9L5 17L22 7Q18 32 -1 23Q-18 20 -20 10Z', locks, ink, 2)
    for (const x of [-5, 14]) {
      oval(x, 1, 6.5, 7, ivory, null)
      oval(x + 1.6, 1, 4, 6, ink, null)
      oval(x + 2, 0, 1.5, 1.55, ivory, null)
      path('M' + (x - 5) + ' -6l10 -2', null, locks, 2)
    }
    path('M-2 12Q8 14 15 10Q9 23 -2 12Z', ivory, ink, 2.4)
    if (style !== 0) oval(-10, 10, 5, 2.7, '#ff746f99', null)
    c.restore()
    arm(-14, -45, 10 + 12 * step, 13, skin)
    return canvas
  }
  if (crew[kind]) {
    const face = '#f3aa70',
      sun = '#ffca90',
      beard = '#533536',
      tint = crew[kind].color
    const striped = kind === 'fede' || kind === 'migue'
    if (atTable) seatedLegs(striped ? face : '#354362', striped ? ivory : hair)
    else
      for (const side of [1, -1]) {
        c.save()
        c.translate(side * 8, -29)
        c.rotate(-side * (0.2 + step * 0.68))
        path('M-7 0H7L6 21H-6Z', striped ? face : '#354362')
        path('M-7 12L7 11 8 19Q15 20 14 25L-7 26Z', striped ? ivory : hair)
        path('M-6 24H13', null, lemon, 2)
        c.restore()
      }
    c.translate(-3, -Math.abs(step) * 4)
    arm(13, -52, 14, -4 + 8 * step, face)
    path('M-17 -20L-15 -34L-23 -40L-18 -56Q1 -68 18 -55L23 -43L17 -37L19 -21Z', tint)
    path('M-15 -37L-9 -29 17 -24 17 -20 -15 -20Z', '#17142560', null)
    if (striped) {
      const stripe = kind === 'fede' ? red : ink
      for (const x of [-10, 2, 14]) path('M' + x + ' -54v31', null, stripe, 6)
      path('M8 -49L16 -50 15 -42 12 -39 8 -42Z', ivory, ink, 1)
      path('M11 -47v5', null, stripe, 2)
    }
    if (kind === 'tu') {
      path('M-12 -56L-4 -46 1 -53 8 -46 13 -56', ivory, ink, 2)
      path('M1 -50V-24', null, ink, 2)
    }
    if (kind === 'carlos') path('M4 -49L-5 -36 2 -36 -1 -26 11 -41 4 -40 9 -49Z', lemon, null)
    if (kind === 'pepe') oval(11, -41, 5, 5, '#ff9126', ivory, 1.3)
    c.save()
    c.translate(2, -78 + Math.abs(step))
    c.rotate(step * 0.04)
    if (kind === 'javier') oval(0, -5, 32, 28, hair)
    oval(0, 0, 24, 26, face)
    path('M-13 9Q-20 -21 7 -23Q29 -17 22 9Q16 25 3 24Z', sun, null)
    oval(-22, 5, 6, 8, face, ink, 2.4)
    if (kind !== 'rafa') {
      if (kind === 'migue' || kind === 'javier') {
        for (let i = 0; i < 8; i++) {
          const a = Math.PI * (1 + i / 7)
          oval(24 * Math.cos(a) - 1, 23 * Math.sin(a) - 3, 7 + (i % 3), 8, hair, ink, 2.2)
        }
      }
      const top = kind === 'david' ? -22 : kind === 'nico' ? -34 : -29
      path(
        'M-20 1Q-32 -11 -21 -25L-24 -31 -13 -28Q3 ' +
          (top - 11) +
          ' 12 ' +
          top +
          'L9 ' +
          (top - 5) +
          'Q31 -27 25 -10L19 -15Q8 -13 3 -18Q-1 -11 -12 -10L-16 0Z',
        kind === 'pepe' ? '#6a422d' : beard,
      )
      path('M-16 -23Q-6 -29 5 -25L-1 -24 -8 -19Z', '#b5704a', null)
    } else path('M-11 -18Q-6 -23 2 -22', null, '#ffe9b8', 3)
    if (['tu', 'david', 'carlos', 'migue', 'pepe'].includes(kind)) {
      path(
        'M-19 1L-10 10Q-2 14 5 10Q17 12 23 5Q21 27 5 27Q-18 25 -19 1Z',
        kind === 'david' ? '#765449' : beard,
        ink,
        1.9,
      )
    }
    if (kind === 'fede' || kind === 'pepe') path('M-4 9Q5 5 16 10L6 10Z', beard, beard, 1)
    if (kind === 'fede') path('M0 22L5 27 14 22Z', beard, ink, 2)
    for (const x of [-5, 15]) {
      oval(x, 1, 6, 6, ivory, null)
      oval(x + 1.6, 1, 3.8, 5, ink, null)
      oval(x + 2, 0, 1.2, 1.6, 'white', null)
      path('M' + (x - 6) + ' -7l11 ' + (x < 0 ? 3 : -3), null, ink, 3.4)
    }
    if (kind === 'javier' || kind === 'pepe') {
      c.save()
      if (kind === 'pepe') c.translate(0, -25)
      path('M-18 -6L1 -6 4 -3 8 -4 9 -7 25 -7 22 4Q13 11 9 -1L3 -1Q-2 13 -14 5Z', hair, ink, 2.8)
      path('M-11 0l6 -4M13 0l5 -4', null, '#8bd0f1', 2)
      c.restore()
    }
    path('M4 5L8 7 11 6', null, '#b55d43', 1.8)
    path(
      kind === 'fede' || kind === 'rafa' ? 'M-4 12Q8 14 17 10Q7 28 -4 12Z' : 'M-3 13Q9 15 16 11Q10 20 -3 13Z',
      ivory,
      ink,
      2,
    )
    c.restore()
    arm(-14, -45, 10 + 11 * step, 12, face)
    if (cafe) return canvas
    c.translate(23, -36 + step * 3)
    if (kind === 'tu') {
      path('M-18 -7H11L17 10Q15 17 7 10L3 6H-9L-17 13Q-26 14 -18 -7Z', hair)
      path('M-14 0H-6M-10 -4V4', null, '#47ffdf', 2.8)
      oval(5, 1, 2.3, 2.3, pink, null)
      oval(10, -2, 2.2, 2.2, lemon, null)
    }
    if (kind === 'fede') {
      oval(0, 0, 13, 13, ivory)
      path('M0 -7L6 -3 4 4 -3 5 -7 -2Z', ink, null)
      path('M-10 -7L-6 -2M5 -4L10 -8M2 3L6 11', null, ink, 2)
    }
    if (kind === 'nico') path('M0 13L9 -28M2 -20L10 -31 14 -17', null, ivory, 4)
    if (kind === 'pepe') oval(0, 1, 9, 9, '#ff8715')
    if (kind === 'migue') path('M-10 -5H10V6H-10Z', red)
    if (kind === 'javier') path('M-9 -9L10 -7 2 12Z', '#f69b25')
    return canvas
  }
  for (const side of [1, -1]) {
    c.save()
    c.translate(side * 8, -29)
    c.rotate(-side * (0.21 + step * 0.67))
    path('M-6 0H6L7 21H-6Z', hero ? skin : '#3e3959')
    path('M-7 12L7 11 8 19Q15 20 14 25L-7 26Z', hero ? red : hair)
    path('M-6 24H13', null, ivory, 2.3)
    c.restore()
  }
  c.translate(-3, -Math.abs(step) * 4)
  arm(11, -47, hero ? 17 : 28, -6 - 7 * step, skin)
  path('M-15 -28L-9 -52Q0 -62 12 -52L16 -29L6 -23 -6 -24Z', shirt)
  path('M-15 -28L15 -32 18 -21 3 -18 -3 -20 -17 -19Z', '#32334d')
  path('M-13 -29L13 -32', null, hero ? '#19a88a' : darken(shirt), 3)
  if (hero) {
    path('M-13 -50L10 -27', null, '#389e8b', 5)
    path('M-13 -38L-20 -37 -24 -20 -7 -19 -5 -33Z', '#368e7f')
    path('M-21 -31L-8 -30', null, '#ffb13b', 2)
  } else if (corb || fiber) {
    for (const [x, y] of [
      [4, -38],
      [-7, -33],
      [10, -28],
    ]) {
      c.save()
      c.translate(x, y)
      path('M0 -5L1 -1 5 -2 2 1 4 4 0 2 -4 5 -2 0 -5 -2 -1 -2Z', lemon, null)
      c.restore()
    }
  } else path('M-11 -39L12 -42', null, boss ? lemon : '#39845e', 5)

  c.save()
  c.translate(2, -74 + Math.abs(step))
  c.rotate(hero ? step * 0.035 : -0.11 + 0.08 * step)
  if (hero) {
    c.save()
    c.translate(-15, -18)
    c.rotate(-0.08 + step * 0.13)
    path(
      'M0 5Q-16 -23 -35 -10L-27 -10Q-49 -1 -42 22L-35 16Q-37 34 -50 27Q-36 47 -19 25L-23 32Q-9 24 -13 7L0 15Z',
      hair,
    )
    path('M-4 5Q-28 -18 -36 7Q-24 -6 -19 7Q-15 24 -33 32Q-7 27 -12 7Z', pink, null)
    path('M-8 9L-35 14 -54 8 -40 20 -17 22 -6 15Z', red, ink, 2.1)
    c.restore()
  } else if (roto) {
    for (let i = 0; i < 5; i++) {
      c.save()
      c.translate(-21 + i * 4, -5)
      c.rotate(0.52 - i * 0.08)
      path('M-5 0Q-10 33 -3 43Q0 49 6 44L4 0Z', hair)
      path('M-5 28L4 27', null, i % 2 ? lemon : red, 4)
      c.restore()
    }
  }
  path('M-21 -9Q-19 -30 11 -23Q31 -18 25 8L29 12 23 14Q20 28 8 26L-8 22 -20 11Z', skin, ink, 4)
  path('M-18 10L-11 0 -6 11Q-2 22 17 23L8 25 -8 21Z', shade, null)
  oval(-17, 8, 6, 7, skin, ink, 2.7)
  if (hero) {
    path(
      'M-19 9L-27 4 -24 -2 -32 2Q-34 -11 -24 -23L-29 -22Q-21 -38 -3 -34L-7 -39Q19 -38 29 -21L35 -11 24 -15 30 -1 10 -16 13 -7 -4 -16Q-11 3 -8 10L-16 0Z',
      hair,
    )
    path('M-28 -13Q-18 -26 9 -21L27 -17 31 -8Q-4 -21 -26 -4Z', red, ink, 2)
    path('M-25 -14L-12 -20 -17 -18 2 -21', null, '#ff8853', 2.4)
    path('M-9 -13L-3 -23 -4 -14 -12 2Z', ink, null)
    path('M-22 -24L-16 -29 -17 -26 -9 -29 -14 -24Z', '#706087', null)
    path('M-3 -2L11 2Q9 13 1 10Z', ivory, ink, 2.2)
    oval(6, 5, 3.8, 5.4, ink, null)
    oval(7, 3, 1.3, 1.5, 'white', null)
    path('M17 2L24 -3 23 7 19 8Z', ivory, ink, 2)
    oval(22, 3, 2.3, 4, ink, null)
    path('M-5 -4L10 2M17 2L24 -4', null, ink, 3.3)
    path('M7 17L15 15', null, ink, 2.4)
    path('M-4 14L3 12', null, ivory, 3)
    oval(-17, 14, 9, 10, lemon)
    oval(-17, 14, 4, 5, '#ff9434', ink, 2)
  } else {
    path('M-17 1L-27 -7 -23 -22 -12 -32 1 -29 17 -31 26 -20 31 -13 14 -16 9 -9 -3 -13 -14 5Z', hair)
    if (fiber) {
      path('M-26 -13Q-30 -30 -5 -32L12 -31Q23 -29 26 -15L36 -11 31 -7 -19 -5 -31 -7Z', lemon)
      path('M-24 -17L24 -20 26 -14 -25 -11Z', pink, ink, 2)
      path('M-13 -2L14 0 15 7Q10 16 -1 9ZM16 0L29 -3 25 8Q18 13 16 6Z', ink, '#ed276e', 3.3)
      path('M-3 6L2 2M21 5L24 0', null, '#55e9eb', 2.8)
    } else {
      if (roto) {
        oval(-5, -21, 28, 17, '#219a6c')
        path('M-29 -21Q-9 -24 20 -17', null, lemon, 7)
        path('M-25 -13Q-6 -19 20 -12', null, red, 5)
      } else if (boss) {
        path('M-20 -14L-30 -32Q-4 -43 26 -32L26 -19 35 -13 27 -9 -18 -10Z', '#36324e')
        path('M-19 -18L25 -21', null, lemon, 4)
        oval(5, -26, 5, 5, lemon)
      } else {
        path('M-19 -10Q-8 -31 13 -26L22 -20 11 -20 -1 -13Z', skin, ink, 2)
        path('M-17 4L-8 13 4 12 11 17 23 13 22 23 18 28 -3 25 -13 19Z', corb ? '#504053' : '#655065', ink, 2)
      }
      oval(1, 3, 8.5, 8, ink, null)
      oval(21, 3, 6, 7, ink, null)
      oval(4, 3, 4, 4.5, lemon, null)
      oval(22, 3, 3, 4, lemon, null)
      path('M-7 -6L8 -2M17 -1L25 -6', null, ink, 3)
    }
    path('M3 19Q8 10 18 14L19 21 7 22Z', ink, ink, 2)
    path('M7 15L10 19 12 15 15 18 16 15Z', ivory, null)
    path('M-9 7L-5 10M-11 9L-7 12', null, '#216866', 1.8)
  }
  c.restore()
  if (hero) {
    arm(-9, -42, 21, -1 + step * 2, skin)
    path('M-6 -36L-5 -45M0 -37L0 -44', null, pink, 3.3)
    c.translate(0, step * 2)
    path('M11 -52L18 -52 21 -37 14 -36Z', ink)
    path('M4 -57L17 -58 38 -71 41 -38 18 -46 6 -46Z', ivory)
    path('M8 -55L21 -56 21 -46 7 -46Z', red, ink, 2)
    oval(39, -54, 8.5, 17.5, red)
    oval(41, -54, 4.5, 12, ink, ink, 1)
  } else {
    arm(-9, -45, 29, -1 + step * 7, skin)
    path('M-3 -41L-1 -48', null, lemon, 4)
    if (corb) {
      path('M21 -44L37 -41 41 -59 23 -62Z', lemon)
      path('M39 -55Q51 -52 39 -45', null, ink, 3)
      oval(31, -61, 11, 5, ivory, ink, 2)
    }
    if (!fiber && !roto && !corb) path('M-37 -42L-16 -46 -12 -38 -35 -33Z', boss ? red : '#628bcb')
  }
  return canvas
}
function darken(c) {
  return c === '#ee4863' ? '#ffb242' : '#192241'
}
export function sprite(kind, t, moving = true, cafe = false) {
  if (look.sprite) return look.sprite(kind)
  const phase = moving ? (cafe ? (2 * Math.floor(t * 8)) % 8 : Math.floor(t * 13) % 8) : -1
  const key = kind + ':' + phase + (cafe ? ':' + cafe : '')
  if (!frames.has(key)) frames.set(key, render(kind, phase, cafe))
  return frames.get(key)
}
