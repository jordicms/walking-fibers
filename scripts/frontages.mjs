// Adapt the drawings and geometry supplied by the pinned checkout of Brisa.
// Nothing in this file, including the canvas bindings, runs in the browser.
import { createCanvas } from '@napi-rs/canvas'
import { writeFile } from 'node:fs/promises'

const round = (value) => Math.round(value * 1000) / 1000
const tidy = (values) => values.map((v) => (typeof v === 'number' ? round(v) : v))

export async function frontages(source, blocks, buildings, group, inside) {
  const { civicCentre } = await source('civicView')
  const { catalog } = await source('shops')
  const { artwork, catalogueStyles } = await source('shopStyle')
  const { elevationArt } = await source('elevationArt')
  const { merchants, berries } = await source('bayerPaint')
  const { bayerSites } = await source('bayer')
  const { offset } = await source('ratlla')
  const { canopies } = await source('evening')
  const byPoly = new Map(blocks.map((b) => [b.p, b]))
  const styles = catalogueStyles(catalog)
  const shops = []
  for (const [index, row] of catalog.entries()) {
    if (!inside(row.p, 0)) continue
    const [bi, edge, side, lo, hi] = row.wall
    // A measured doorway (e.g. García Julve) can sit behind the original overhang.
    const corrected = group.find((b) => b.elevations?.[0]?.retailBase?.id === row.id)
    const wall = byPoly.get(corrected?.p ?? buildings[bi].p)
    if (!wall) throw Error('Falta el frente de ' + row.name)
    const style = styles[index]
    const slot = shops.length
    shops.push({
      name: row.sign || row.name,
      art: artwork[style.elevation],
      colors: style.palette.slice(0, 3),
    })
    ;(wall.shops ??= []).push({ edge, side, lo, hi, slot })
  }
  // 14 x 15 cells at 272 x 136 pixels fit in a single 4096px texture.
  const columns = 14,
    rows = Math.ceil(shops.length / columns)
  const atlas = createCanvas(columns * 272, rows * 136)
  const c = atlas.getContext('2d')
  for (const [i, shop] of shops.entries()) {
    c.save()
    c.translate((i % columns) * 272, Math.floor(i / columns) * 136)
    c.scale(272 / 512, 136 / 256)
    c.beginPath()
    c.rect(0, 0, 512, 256)
    c.clip()
    elevationArt(c, shop.art)
    c.restore()
  }
  // The original alpha is a glass mask. Tint the transparent panes in navy.
  c.globalCompositeOperation = 'destination-over'
  c.fillStyle = '#28465a'
  c.fillRect(0, 0, atlas.width, atlas.height)
  await writeFile('data/comercios.webp', atlas.toBuffer('image/webp', 89))
  const paintings = []
  for (const [id, draw, frame, w, h, px, py] of [
    ['mural', merchants, offset(bayerSites.mural, 6.3355, 0.37), 23.737, 2.113, 2048, 240],
    ['rosa', berries, offset(bayerSites.rosa, 0, 0.49), 6.829, 2.892, 768, 288],
  ]) {
    const sheet = createCanvas(px, py)
    draw(sheet.getContext('2d'), px, py)
    await writeFile('data/' + id + '.webp', sheet.toBuffer('image/webp', 93))
    paintings.push({ id, frame, w, h })
  }

  // The wall facing the theatre spans two separate cadastral plots.
  const [mx, mz, ma] = paintings[0].frame
  for (const block of blocks) {
    block.p.forEach(([x, z], i) => {
      const [u, v] = block.p[(i + 1) % block.p.length]
      const dx = (x + u) / 2 - mx,
        dz = (z + v) / 2 - mz
      if (
        Math.hypot(u - x, v - z) > 8 &&
        Math.abs(dx * Math.sin(ma) + dz * Math.cos(ma)) < 0.8 &&
        Math.hypot(dx, dz) < 11
      )
        block.mural = i
    })
  }
  if (blocks.filter((b) => b.mural != null).length !== 2) throw Error('Revisar el soporte del mural de Bayer')
  // Capture the same solids, glass, doorways, posters and roof pitches used
  // by Brisa. Assign them to each monument so its cutaway moves as one piece.
  const civic = {}
  function at(x, z) {
    const id = x < -1000 ? 'townHall' : x > -840 ? 'moll' : 'theatre'
    return (civic[id] ??= { boxes: [], panes: [], labels: [] })
  }
  const batch = {
    block(color, x, y, z, ...dimensions) {
      if (z > -263 && x < -840) return // Pots are separate street furniture.
      at(x, z).boxes.push(tidy([color, x, y, z, ...dimensions]))
    },
    add(shape, ...args) {
      this.block(...args)
    },
  }
  function face(...args) {
    const color = args.pop()
    at(args[0][0], args[0][2]).panes.push([color, ...args.map(tidy)])
  }
  civicCentre({
    batch,
    glass: { quad: face },
    roof: { tri: face },
    height: () => 0,
    plants: {},
    lights: [],
    square() {},
    palm() {},
    letters(text, x, y, z, ...args) {
      at(x, z).labels.push(tidy([text, x, y, z, ...args]))
    },
  })
  return { shops, columns, rows, civic, paintings, canopies }
}

export async function parking(source, inside) {
  const { carPark } = await source('bayerParking')
  const { bayerSites } = await source('bayer')
  const { footprint } = await source('ratlla')
  // Curbside extras, oriented along the local street, plus a selection of
  // actual parking spaces on the former railway from Brisa's parking plan.
  const poses = [
    [-906.18, -254.6, 0.084],
    [-904.68, -232.8, Math.PI + 0.084],
    [-970.25, -284, -0.105],
    [-971.2, -275, Math.PI - 0.105],
    [-975.72, -237, -0.095],
    [-982.5, -153.5, -0.076],
    [-985, -118, Math.PI - 0.07],
    [-965.2, -345, 0.09],
    [-851.9, -146.5, 0.054],
    [-852.83, -169.5, Math.PI + 0.054],
    [-815.9, -118.3, 0.076],
    [-1545.88, -37.4, -0.094],
    [-1547.95, -15.7, Math.PI - 0.094],
    [-1548.7, -8, -0.094],
    [-1021.7, -269.1, -0.055 + Math.PI / 2],
    [-1030, -269.62, -0.055 + Math.PI / 2],
    [-903.65, -175.2, 0.073],
    [-902.2, -153.82, Math.PI + 0.073],
  ]
  const { filled } = carPark(bayerSites, [], [])
  for (const [i, spot] of filled.entries())
    if (i % 4 === 0 && inside(spot.p, -4)) poses.push([...spot.p, -spot.a])
  return poses.map(([x, z, a], i) => ({
    x: round(x),
    z: round(z),
    a: round(a),
    style: i % 6,
    p: footprint([x, z, a], 1.8, 4.14).map(tidy),
  }))
}
