// Packs the CC0 props by Quaternius and Kenney that the 3D looks use into data/atrezo.bin.
// node scripts/atrezo.mjs <folder with the original .glb files, named pack~prop.glb>
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'

const folder = process.argv[2]
if (!folder) throw Error('Usage: node scripts/atrezo.mjs <folder with the original .glb files>')
await MeshoptSimplifier.ready
// name: [file, height or width in metres, most triangles, colour for the untextured ones]
const list = {
  cross: ['kenney~gravestone-cross', 1.7, 222, '#8a8780'],
  tomb: ['kenney~gravestone-round', 1.35, 178, '#807e7a'],
  slab: ['kenney~gravestone-bevel', 1.45, 174, '#8d8a86'],
  relic: ['kenney~gravestone-decorative', 1.7, 92, '#7c7a78'],
  ruin: ['kenney~gravestone-broken', 1.1, 134, '#85827c'],
  calvary: ['kenney~cross-column', 2.9, 200, '#8a8780'],
  obelisk: ['kenney~pillar-obelisk', 3.4, 76, '#8a8780'],
  basket: ['kenney~fire-basket', 0.55, 196, '#2c2a30'],
  fence: ['kenney~iron-fence', 1.5, 376, '#25242a'],
  urn: ['kenney~urn-round', 1.3, 230, '#a89c88'],
  coffin: ['kenney~coffin-old', 0.7, 216, '#54402f'],
  candles: ['modular_dungeon_pack~Candelabrum_tall', 1.9, 420],
  torch: ['modular_dungeon_pack~Torch_wall', 0.9, 300],
  bones: ['modular_dungeon_pack~Bones', 0.3, 320],
  broken: ['modular_dungeon_pack~Column_Broken', 1.9, 140],
  horse: ['modular_dungeon_1~Statue_Horse', 3, 900],
  column: ['house_interior_pack~Column_Round2', 3.6, 400],
  vase: ['modular_dungeon_1~Vase', 1.1, 220],
  banner: ['modular_dungeon_1~Banner_wall', 2, 300],
  sack: ['modular_dungeon_1~Bag_Standing', 0.75, 220],
  barrel: ['modular_dungeon_pack~Barrel', 1.15, 300],
  crate: ['real_time_strategy_pack~Crate_Stack1', 1.5, 300],
  cart: ['medieval_village_pack~Cart', 1.5, 700],
  hay: ['medieval_village_pack~Hay', 1, 260],
  stall: ['medieval_village_pack~MarketStand_1', 2.7, 700],
  well: ['modular_medieval_buildings_pack~Well', 2.8, 152],
  signA: ['cyberpunk_pack~Sign_1', 2.4, 52],
  signB: ['cyberpunk_pack~Sign_2', 2.4, 52],
  signC: ['cyberpunk_pack~Sign_3', 2.2, 52],
  signD: ['cyberpunk_pack~Sign_4', 2.4, 52],
  cornerA: ['cyberpunk_pack~Sign_Corner_1', 2.6, 124],
  cornerB: ['cyberpunk_pack~Sign_Corner_2', 2.6, 124],
  small: ['cyberpunk_pack~Sign_Small_1', 1, 52],
  ac: ['cyberpunk_pack~AC_Stacked', 1.6, 500],
  tv: ['cyberpunk_pack~TV_1', 1.6, 312],
  computer: ['cyberpunk_pack~Computer_Large', 2.1, 900],
  lamp: ['cyberpunk_pack~Light_Street_1', 5, 400],
  cargo: ['modular_sci_fi~Props_Crate', 1.3, 420],
  loot: ['cyberpunk_pack~Lootbox', 1, 400],
}
const head = {},
  chunks = []
let offset = 0
const sizes = { VEC3: 3, SCALAR: 1 },
  types = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
for (const [name, [title, high, most, plain]] of Object.entries(list)) {
  const file = await readFile(join(folder, title + '.glb'))
  const long = file.readUInt32LE(12),
    json = JSON.parse(file.subarray(20, 20 + long)),
    bin = file.subarray(28 + long)
  const read = (i) => {
    const a = json.accessors[i],
      v = json.bufferViews[a.bufferView],
      n = sizes[a.type],
      Type = types[a.componentType]
    const stride = v.byteStride || n * Type.BYTES_PER_ELEMENT,
      out = []
    for (let k = 0; k < a.count; k++) {
      const at = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0) + k * stride
      out.push(...new Type(bin.buffer.slice(at, at + n * Type.BYTES_PER_ELEMENT)))
    }
    return out
  }
  const groups = new Map()
  const walk = (i, parent) => {
    const n = json.nodes[i],
      m = new T.Matrix4()
    if (n.matrix) m.fromArray(n.matrix)
    else
      m.compose(
        new T.Vector3(...(n.translation ?? [0, 0, 0])),
        new T.Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
        new T.Vector3(...(n.scale ?? [1, 1, 1])),
      )
    m.premultiply(parent)
    for (const p of json.meshes[n.mesh]?.primitives ?? []) {
      const mat = json.materials?.[p.material]
      const key = plain ? 'Plain' : (mat?.name ?? 'Plain')
      if (!groups.has(key))
        groups.set(key, {
          color:
            plain ??
            '#' + new T.Color(...(mat?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1])).getHexString(),
          pos: [],
          index: [],
        })
      const g = groups.get(key),
        from = g.pos.length / 3,
        pos = read(p.attributes.POSITION),
        v = new T.Vector3()
      for (let k = 0; k < pos.length; k += 3) g.pos.push(...v.fromArray(pos, k).applyMatrix4(m))
      const index = p.indices == null ? pos.slice(0, pos.length / 3).map((_, k) => k) : read(p.indices)
      g.index.push(...index.map((k) => k + from))
    }
    n.children?.forEach((c) => walk(c, m))
  }
  json.scenes[json.scene ?? 0].nodes.forEach((n) => walk(n, new T.Matrix4()))
  const box = new T.Box3()
  for (const g of groups.values())
    for (let k = 0; k < g.pos.length; k += 3) box.expandByPoint(new T.Vector3().fromArray(g.pos, k))
  const size = box.getSize(new T.Vector3()),
    mid = box.getCenter(new T.Vector3()),
    k = high / size.y
  const total = [...groups.values()].reduce((s, g) => s + g.index.length / 3, 0)
  const parts = []
  for (const [mat, g] of groups) {
    const pos = Float32Array.from(g.pos, (v, i) => (v - [mid.x, box.min.y, mid.z][i % 3]) * k)
    const first = new Map(),
      alias = []
    for (let i = 0; i < pos.length / 3; i++) {
      const id = [0, 1, 2].map((j) => Math.round(pos[i * 3 + j] * 500)).join()
      if (!first.has(id)) first.set(id, i)
      alias.push(first.get(id))
    }
    let index = Uint32Array.from(g.index, (i) => alias[i])
    const goal = Math.max(8, Math.floor(((g.index.length / 3) * most) / total)) * 3
    if (goal < index.length) index = MeshoptSimplifier.simplify(index, pos, 3, goal, 0.3)[0]
    const used = [...new Set(index)],
      order = new Map(used.map((v, i) => [v, i]))
    const data = Int16Array.from([
      ...used.flatMap((v) => [0, 1, 2].map((j) => Math.round(pos[v * 3 + j] * 1000))),
      ...[...index].map((v) => order.get(v)),
    ])
    parts.push([mat, g.color, used.length, index.length, offset])
    const bytes = Buffer.from(data.buffer)
    chunks.push(bytes)
    offset += bytes.length
  }
  head[name] = { size: [size.x * k, high, size.z * k].map((v) => +v.toFixed(2)), parts }
  console.log(
    name,
    head[name].size.join('×'),
    parts.reduce((s, p) => s + p[3] / 3, 0),
    parts.map((p) => p[0]).join(),
  )
}
let text = Buffer.from(JSON.stringify(head))
text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, ' ')])
const lead = Buffer.alloc(4)
lead.writeUInt32LE(text.length)
const out = Buffer.concat([lead, text, ...chunks])
await writeFile('data/atrezo.bin', out)
console.log('data/atrezo.bin', Math.round(out.length / 1024), 'KiB')
