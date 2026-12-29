// Adaptación del proceso de jordicms/benidoom (scripts/sector.mjs).
// Solo se necesita la copia de Brisa para actualizar la cartografía.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { Color } from 'three'
import { frontages, parking } from './frontages.mjs'

const revision = '429faae83169a67a05279f318bc8259c7a07622b'
const origin = 'https://github.com/jordicms/gtaksim.git'
const root = '.cache/brisa-' + revision
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim()
await mkdir(root, { recursive: true })
if (!existsSync(root + '/.git')) {
  git('init', '-q')
  git('remote', 'add', 'origin', origin)
  git('sparse-checkout', 'set', 'src', 'data')
}
if (!existsSync(root + '/data/benicassim.json')) {
  git('fetch', '--depth=1', '--filter=blob:none', 'origin', revision)
  git('checkout', '-q', '--detach', revision)
}
if (git('rev-parse', 'HEAD') !== revision || git('status', '--porcelain', '--', 'src', 'data'))
  throw Error('Se esperaba una copia limpia de Brisa en ' + root)

const source = (name) => import('../' + root + '/src/' + name + '.js')
const { cityBlocks } = await source('cityBlocks')
const { recipe } = await source('blocks')
const { lineX } = await source('geo')
const { suspended, openCourt, civicBlock } = await source('civic')
const { visits, special } = await source('visits')
const { model } = await source('landmarks')
const { arbolado } = await source('arboladoCasco')
const { plaza, station } = await source('town')
const { laneWidth } = await source('streets')
const { catalog } = await source('shops')
const { angelita } = await source('parcelasA/angelita')
const map = JSON.parse(await readFile(root + '/data/benicassim.json', 'utf8'))

// Metros en el sistema de Brisa. Los límites son jugables, el margen llena la pantalla.
const bounds = [-1600, -420, -760, 60]
const [left, top, right, bottom] = bounds
function inside([x, z], margin = 48) {
  return x > left - margin && z > top - margin && x < right + margin && z < bottom + margin
}
function near(p) {
  return (
    p.some(([x]) => x >= left - 48) &&
    p.some(([x]) => x <= right + 48) &&
    p.some(([, z]) => z >= top - 48) &&
    p.some(([, z]) => z <= bottom + 48)
  )
}

// Los índices de puertas, voladizos y plantas corregidas remiten al catálogo completo.
const { buildings, fronts } = cityBlocks(map)
const subset = buildings.filter((b) => near(b.p) && !suspended(b) && !openCourt(b))
const { group } = recipe(
  subset,
  left,
  top,
  () => 0,
  (z) => lineX(map.shore, z),
  fronts,
)
const civicIds = { '#f2eee8': 'theatre', '#decaab': 'townHall', '#e6ab83': 'moll' }
const blocks = group
  .filter((b) => !b.overhang && b.h > 0)
  .map((b) => ({
    p: b.p,
    h: +b.h.toFixed(2),
    civic: civicIds[civicBlock(b)],
    holes: b.holes?.length ? b.holes : undefined,
    fronts: [...new Set([...Object.keys(b.fronts ?? {}), ...Object.keys(b.elevations ?? {})].map(Number))],
  }))
for (const b of subset.filter(special)) blocks.push({ p: b.p, church: true })
blocks.push({ p: station, h: 8.25, fronts: [], civic: 'station' })
await mkdir('data', { recursive: true })
const streetscape = await frontages(source, blocks, buildings, group, inside)
const cars = await parking(source, inside)
const roads = map.roads
  .filter((r) => near(r.p))
  .map((r) => ({ name: r.name, kind: r.kind, w: laneWidth(r), p: r.p }))
const trees = arbolado.flatMap((t) => t.p).filter((p) => inside(p))
const rails = map.tracks.filter(([kind, p]) => kind === 'rail' && near(p)).map(([, p]) => p)
const parks = map.parks.filter(near)
for (const [kind, p] of map.surfaces) if (['grass', 'garden', 'wood'].includes(kind) && near(p)) parks.push(p)
const crossings = map.crossings.filter((p) => inside(p))
const corb = catalog.find((c) => c.id === 'el-corb')
// El Tren está dibujado en la fachada de Angelita y no tiene entrada de catálogo.
const [id, i] = angelita.find((row) => row[4].sign?.includes('tren'))
const a = buildings[id].p[i],
  b = buildings[id].p[i + 1]
const trainBlock = blocks.find((b) => b.p === buildings[id].p)
trainBlock.train = i
const train = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const sites = [
  { name: 'Sant Tomàs', x: -970.6, z: -251.9 },
  { name: 'El Trinquet', x: -932.5, z: -327.4 },
  { name: 'El Corb', x: corb.walk[0], z: corb.walk[1] },
  { name: 'El Tren de la Costa', x: +train[0].toFixed(2), z: +(train[1] - 3).toFixed(2) },
]

// La cúpula y la torre son la malla de Brisa, con coordenadas locales en centímetros.
const [, [x, z], yaw] = visits[5]
const church = model(5).geometry.rotateY(yaw)
const { position, color } = church.attributes
const mesh = Buffer.alloc(position.count * 9 + church.index.count * 2)
if (position.count >= 65536) throw Error('La iglesia ya no cabe en índices de 16 bits')
for (let j = 0; j < position.count; j++) {
  const rgb = new Color().fromBufferAttribute(color, j).convertLinearToSRGB()
  for (let k = 0; k < 3; k++) {
    mesh.writeInt16LE(Math.round(position.array[j * 3 + k] * 100), j * 9 + k * 2)
    mesh.writeUInt8(Math.round(rgb.toArray()[k] * 255), j * 9 + 6 + k)
  }
}
church.index.array.forEach((v, j) => mesh.writeUInt16LE(v, position.count * 9 + j * 2))
const sector = {
  revision,
  bounds,
  sites,
  blocks,
  streetscape,
  cars,
  roads,
  parks,
  rails,
  trees,
  plaza,
  crossings,
  church: { x, z, count: position.count },
}
await writeFile('data/casco.json', JSON.stringify(sector) + '\n')
await writeFile('data/iglesia.bin', mesh)
console.log({
  revision,
  volumes: blocks.length,
  roads: roads.length,
  trees: trees.length,
  shops: streetscape.shops.length,
  cars: cars.length,
  sites,
  church: sector.church,
})
