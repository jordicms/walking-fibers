// Original inked characters, drawn at multiple poses and cached at sprite resolution.
// Feet at (0,0). Arm, head, stride and hair have independent animation phases.
const ink = '#161528',
  hair = '#272138',
  pink = '#f21859',
  red = '#e32642',
  lemon = '#ffe24b',
  ivory = '#fff3ce'
const frames = new Map()
function render(kind, phase) {
  const hero = kind === 'hero',
    fiber = kind === 'fiber',
    roto = kind === 'roto',
    corb = kind === 'corb',
    boss = kind === 'boss'
  const skin = hero ? '#ffbf82' : fiber ? '#92dfae' : roto ? '#86cba6' : '#b0d98e'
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
export function sprite(kind, t, moving = true) {
  const phase = moving ? Math.floor(t * 13) % 8 : -1
  const key = kind + phase
  if (!frames.has(key)) frames.set(key, render(kind, phase))
  return frames.get(key)
}
