import { Batch } from './geometry.js'

// Compact three-door with a cut-back hatch, or taller estate. Local +Z is the bonnet.
const ink = '#201c31',
  tyre = '#242035',
  chrome = '#b2ccca',
  shine = '#fff6d2'
const paints = ['#ff4147', '#15c4b3', '#ffc32a', '#f7eed4', '#438ef1', '#dc597f']
export function parkedCar({ x, z, a, style }) {
  const b = new Batch()
  const wagon = style === 1 || style === 3
  const body = paints[style],
    roof = style === 0 || style === 1 ? shine : body
  const top = wagon ? 1.58 : 1.41,
    back = wagon ? -1.64 : -1.25
  const slab = (color, u, y, v, w, h, d) => b.box(color, u, y, v, w, h, d)
  const quad = (c, p, q, r, s, f = 1) => b.quad(c, p, q, r, s, f)

  // Chamfer the corners of the bumpers, window line and roof.
  function ring(y, front, rear, w, corner) {
    return [
      [-w + corner, front],
      [w - corner, front],
      [w, front - corner],
      [w, rear + corner],
      [w - corner, rear],
      [-w + corner, rear],
      [-w, rear + corner],
      [-w, front - corner],
    ].map(([u, v]) => [u, y, v])
  }
  function belt(low, high, paint, glass = false) {
    for (let i = 0; i < 8; i++) {
      const n = (i + 1) % 8
      const color = glass ? (i % 2 ? ink : i === 0 ? '#377387' : '#213f58') : paint
      quad(color, low[i], low[n], high[n], high[i], [0.74, 0.56, 0.52, 0.62, 0.65, 0.82, 0.94, 0.87][i])
    }
  }
  const sill = ring(0.24, 2.01, -2.01, 0.87, 0.19),
    skirt = ring(0.41, 2.08, -2.08, 0.91, 0.2)
  const waist = ring(0.91, 2.01, -2.01, 0.885, 0.18)
  belt(sill, skirt, ink)
  belt(skirt, waist, body)
  const low = ring(0.94, 1.11, -1.79, 0.854, 0.11),
    high = ring(top, 0.34, back, 0.735, 0.13)
  slab(body, 0, 0.865, 0, 1.73, 0.064, 3.8)
  slab(ink, 0, 0.922, 0, 1.73, 0.024, 2.86)
  belt(low, high, body, true)
  const cap = ring(top + 0.047, 0.31, back + 0.04, 0.713, 0.12)
  belt(high, cap, body)
  for (let i = 0; i < 8; i++) b.tri(roof, cap[i], cap[(i + 1) % 8], [0, top + 0.07, (back + 0.31) / 2])
  // Windshield reflection, wipers, bonnet creases and hatch.
  quad('#74c8d1', [-0.7, 0.98, 1.068], [-0.42, 0.98, 1.068], [0.17, top, 0.353], [-0.2, top, 0.353])
  quad('#a4d8db', [-0.36, 0.98, 1.068], [-0.27, 0.98, 1.068], [0.32, top, 0.353], [0.23, top, 0.353])
  slab(ink, 0, 0.945, 1.12, 1.52, 0.04, 0.055)
  slab(body, 0, 0.911, 1.53, 1.61, 0.045, 0.73)
  slab(body, 0, 0.916, -1.87, 1.62, 0.043, 0.23)
  slab(ink, 0, 0.42, 2.055, 1.15, 0.22, 0.07)
  slab(ink, 0, 0.74, 2.038, 0.78, 0.126, 0.055)
  for (const s of [-1, 1]) {
    slab(shine, 0, 0.5, s * 2.087, 0.49, 0.108, 0.026)
    slab(ink, 0.589 * s, 0.703, 2.029, 0.469, 0.176, 0.057)
    slab('#fff9a4', 0.589 * s, 0.73, 2.06, 0.39, 0.113, 0.063)
    slab('#f52740', 0.64 * s, 0.724, -2.019, 0.389, 0.15, 0.07)
    slab(ink, 0.85 * s, 0.96, 0.78, 0.24, 0.093, 0.11)
    slab(body, 1.005 * s, 1.018, 0.78, 0.19, 0.102, 0.2)
    slab(ink, 0.891 * s, 0.69, -0.32, 0.045, 0.045, 2.2)
    slab(chrome, 0.906 * s, 0.779, -0.27, 0.04, 0.067, 0.21)
    quad(
      ink,
      [0.86 * s, 0.94, -0.46],
      [0.86 * s, 0.94, -0.32],
      [0.74 * s, top, -0.32],
      [0.74 * s, top, -0.46],
    )
    slab(wagon ? ink : shine, 0.63 * s, top + 0.073, (back + 0.29) / 2, 0.046, 0.023, 0.24 - back)
    if (style === 0 || style === 4) slab(shine, 0.21 * s, 0.96, 1.53, 0.145, 0.013, 0.73)
    for (const v of [-1.32, 1.31]) {
      for (const [color, r, d] of [
        [tyre, 0.365, 0.931],
        [chrome, 0.227, 0.934],
        [ink, 0.113, 0.938],
      ]) {
        for (let i = 0; i < 12; i++) {
          const p = (j) => [
            s * d,
            0.37 + r * Math.cos((j * Math.PI) / 6),
            v + r * Math.sin((j * Math.PI) / 6),
          ]
          b.tri(color, [s * d, 0.37, v], p(i), p(i + 1))
          if (color === tyre)
            quad(ink, p(i), p(i + 1), [s * 0.68, ...p(i + 1).slice(1)], [s * 0.68, ...p(i).slice(1)])
        }
      }
    }
  }
  const mesh = b.mesh()
  mesh.rotation.y = a
  mesh.position.set(x, 0, z)
  return mesh
}
