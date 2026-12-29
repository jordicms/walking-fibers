import { booth } from '../maqueta/scene.js'
import { seeded } from '../paving.js'

// The studio portraits of the model, made again by hand in each material.
const makers = {
  oleo(c, src, size) {
    const random = seeded(9)
    c.drawImage(src, 0, 0)
    const data = c.getImageData(0, 0, size, size).data
    c.lineCap = 'round'
    for (const [n, width, long] of [
      [5200, 17, 26],
      [15000, 8, 15],
      [30000, 3.6, 8],
    ])
      for (let i = 0; i < n; i++) {
        const x = Math.floor(random() * size),
          y = Math.floor(random() * size)
        const at = (u, v) => {
          const k = (Math.min(size - 1, Math.max(0, v)) * size + Math.min(size - 1, Math.max(0, u))) * 4
          return data[k] * 0.3 + data[k + 1] * 0.59 + data[k + 2] * 0.11
        }
        const gx = at(x + 5, y) - at(x - 5, y),
          gy = at(x, y + 5) - at(x, y - 5),
          force = Math.hypot(gx, gy)
        if (width < 4 && force < 14) continue
        const a = force > 9 ? Math.atan2(gx, -gy) : 0.8 + Math.sin(x * 0.012) + random() * 0.4
        const k = (y * size + x) * 4,
          m = 0.9 + random() * 0.2
        c.strokeStyle = 'rgb(' + [0, 1, 2].map((j) => data[k + j] * m + (random() - 0.5) * 16).join() + ')'
        c.lineWidth = width
        c.beginPath()
        c.moveTo(x - (Math.cos(a) * long) / 2, y - (Math.sin(a) * long) / 2)
        c.lineTo(x + (Math.cos(a) * long) / 2, y + (Math.sin(a) * long) / 2)
        c.stroke()
      }
  },
  lana(c, src, size) {
    c.drawImage(src, 0, 0)
    const data = c.getImageData(0, 0, size, size).data,
      w = 9,
      h = 7.2
    c.fillStyle = '#2a2438'
    c.fillRect(0, 0, size, size)
    c.lineCap = 'round'
    c.lineWidth = 4.7
    for (let y = -1; y < size / h + 1; y++)
      for (let x = 0; x < size / w; x++) {
        const u = Math.min(size - 1, Math.floor((x + 0.5) * w)),
          v = Math.max(0, Math.min(size - 1, Math.floor((y + 0.5) * h)))
        const k = (v * size + u) * 4,
          m = 0.92 + ((x * 7 + y * 13) % 5) * 0.03
        for (const s of [-1, 1]) {
          c.strokeStyle = 'rgb(' + [0, 1, 2].map((j) => data[k + j] * m * (s > 0 ? 0.92 : 1.04)).join() + ')'
          c.beginPath()
          c.moveTo((x + 0.5) * w + s * 1.4, (y + 1) * h)
          c.lineTo((x + 0.5) * w + s * 3.1, y * h + 0.5)
          c.stroke()
        }
      }
  },
  trencadis(c, src, size) {
    // A broken-tile ground behind each porcelain head.
    c.drawImage(src, 0, 0)
    const image = c.getImageData(0, 0, size, size),
      { data } = image,
      random = seeded(4),
      cell = 48
    const n = Math.ceil(size / cell) + 2
    const seeds = Array.from({ length: n * n }, () => [random(), random(), 0.78 + random() * 0.34])
    for (let face = 0; face < 9; face++) {
      const ox = (face % 3) * 288,
        oy = Math.floor(face / 3) * 288,
        o = (oy * size + ox) * 4
      const back = [data[o], data[o + 1], data[o + 2]]
      for (let y = oy; y < oy + 288; y++)
        for (let x = ox; x < ox + 288; x++) {
          const k = (y * size + x) * 4
          if (
            Math.abs(data[k] - back[0]) + Math.abs(data[k + 1] - back[1]) + Math.abs(data[k + 2] - back[2]) >
            26
          )
            continue
          let a = 1e9,
            b = 1e9,
            tone = 1
          const i = Math.floor(x / cell),
            j = Math.floor(y / cell)
          for (let v = -1; v < 2; v++)
            for (let u = -1; u < 2; u++) {
              const s = seeds[(j + v + 1) * n + i + u + 1]
              const d = Math.hypot((i + u + s[0]) * cell - x, (j + v + s[1]) * cell - y)
              if (d < a) [b, a, tone] = [a, d, s[2]]
              else if (d < b) b = d
            }
          for (let m = 0; m < 3; m++) data[k + m] = b - a < 5 ? 246 - m * 6 : Math.min(255, back[m] * tone)
        }
    }
    c.putImageData(image, 0, 0)
  },
}
let studio
export function portraits(kind) {
  studio ??= booth()
  const faces = document.createElement('canvas')
  faces.width = faces.height = 864
  makers[kind](faces.getContext('2d', { willReadFrequently: true }), studio.canvas, 864)
  return { faces: faces.toDataURL('image/jpeg', 0.86), sprites: studio.sprites }
}
