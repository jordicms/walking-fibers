// Packs the CC0 characters and animations by Quaternius that the 3D looks use into data/elenco.bin.
// node scripts/cast.mjs <folder with the original .glb files>
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { MeshoptSimplifier } from 'meshoptimizer'

const folder = process.argv[2]
if (!folder) throw Error('Usage: node scripts/cast.mjs <folder with the original .glb files>')
await MeshoptSimplifier.ready

const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }
const types = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
async function open(name) {
  const file = await readFile(join(folder, name + '.glb'))
  const long = file.readUInt32LE(12),
    json = JSON.parse(file.subarray(20, 20 + long)),
    bin = file.subarray(28 + long)
  const read = (i) => {
    const a = json.accessors[i],
      v = json.bufferViews[a.bufferView],
      n = sizes[a.type],
      Type = types[a.componentType],
      stride = v.byteStride || n * Type.BYTES_PER_ELEMENT
    const out = new Float32Array(a.count * n)
    for (let k = 0; k < a.count; k++) {
      const at = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0) + k * stride
      const part = new Type(bin.buffer.slice(at, at + n * Type.BYTES_PER_ELEMENT))
      for (let j = 0; j < n; j++) out[k * n + j] = part[j]
    }
    return out
  }
  return { json, read }
}

// The fingers move with the hand. That leaves 23 bones.
const keep =
  'root pelvis spine_01 spine_02 spine_03 neck_01 Head clavicle_l upperarm_l lowerarm_l hand_l clavicle_r upperarm_r lowerarm_r hand_r thigh_l calf_l foot_l ball_l thigh_r calf_r foot_r ball_r'.split(
    ' ',
  )
function bones({ json }) {
  const parent = new Map()
  json.nodes.forEach((n, i) => n.children?.forEach((c) => parent.set(c, i)))
  return json.skins[0].joints.map((i) => {
    while (!keep.includes(json.nodes[i].name)) i = parent.get(i)
    return keep.indexOf(json.nodes[i].name)
  })
}

const chunks = [],
  head = { bones: keep, meshes: {}, clips: {} }
let offset = 0
function store(array) {
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength)
  const at = offset
  const pad = Buffer.alloc((4 - (bytes.length % 4)) % 4)
  chunks.push(bytes, pad)
  offset += bytes.length + pad.length
  return [at, array.length]
}

function mesh(file, name, pick, budgets) {
  const { json, read } = file,
    map = bones(file)
  const primitive = json.meshes.find((m) => pick(m.name)).primitives[0],
    a = primitive.attributes
  const pos = read(a.POSITION),
    nor = read(a.NORMAL),
    joints = read(a.JOINTS_0),
    weights = read(a.WEIGHTS_0)
  const index = Uint32Array.from(read(primitive.indices))
  // Join the seams of the texture, which these looks do not use.
  const first = new Map(),
    alias = new Uint32Array(pos.length / 3)
  for (let i = 0; i < alias.length; i++) {
    const key = [0, 1, 2].map((k) => Math.round(pos[i * 3 + k] * 1e4)).join()
    if (!first.has(key)) first.set(key, i)
    alias[i] = first.get(key)
  }
  const joined = index.map((i) => alias[i])
  const lods = budgets.map((n) =>
    n * 3 >= joined.length ? joined : MeshoptSimplifier.simplify(joined, pos, 3, n * 3, 0.05)[0],
  )
  const used = [...new Set(lods.flatMap((l) => [...l]))].sort((x, y) => x - y),
    order = new Map(used.map((v, i) => [v, i]))
  const P = new Int16Array(used.length * 3),
    N = new Int8Array(used.length * 4),
    J = new Uint8Array(used.length * 4),
    W = new Uint8Array(used.length * 4)
  const sum = new Float32Array(pos.length)
  for (let i = 0; i < alias.length; i++) for (let k = 0; k < 3; k++) sum[alias[i] * 3 + k] += nor[i * 3 + k]
  used.forEach((v, i) => {
    const l = Math.hypot(sum[v * 3], sum[v * 3 + 1], sum[v * 3 + 2]) || 1
    for (let k = 0; k < 3; k++) {
      P[i * 3 + k] = Math.round(pos[v * 3 + k] * 10000)
      N[i * 4 + k] = Math.round((sum[v * 3 + k] / l) * 127)
    }
    const share = {}
    for (let k = 0; k < 4; k++) {
      const b = map[joints[v * 4 + k]]
      share[b] = (share[b] ?? 0) + weights[v * 4 + k]
    }
    const list = Object.entries(share).sort((x, y) => y[1] - x[1])
    let left = 255
    list.forEach(([b, w], k) => {
      J[i * 4 + k] = b
      W[i * 4 + k] = k ? Math.round(w * 255) : 0
      if (k) left -= W[i * 4 + k]
    })
    W[i * 4] = left
  })
  head.meshes[name] = {
    pos: store(P),
    nor: store(N),
    joint: store(J),
    weight: store(W),
    lods: lods.map((l) => store(Uint16Array.from(l, (v) => order.get(v)))),
  }
  console.log(name, used.length, 'vertices', lods.map((l) => l.length / 3).join(' / '), 'triangles')
}

const male = await open('superhero-male-fullbody')
mesh(male, 'body', (n) => n.startsWith('Sphere'), [9000, 3200])
mesh(male, 'brows', (n) => n === 'Face', [220, 80])
mesh(male, 'eyes', (n) => n === 'Face.001', [260, 120])
for (const n of ['beard', 'buns', 'buzzed', 'long', 'simpleparted'])
  mesh(await open('hair-' + n), n, () => true, n === 'long' || n === 'buns' ? [1500, 500] : [700, 260])

// Rest pose: local position and rotation of each bone, and the inverse bind matrices.
const nodes = (file, name) => file.json.nodes.find((n) => n.name === name)
head.parents = keep.map((name) => {
  const { json } = male
  const i = json.nodes.findIndex((n) => n.name === name)
  const p = json.nodes.find((n) => n.children?.includes(i))
  return keep.indexOf(p?.name)
})
head.rest = keep.map((n) => [
  nodes(male, n).translation ?? [0, 0, 0],
  nodes(male, n).rotation ?? [0, 0, 0, 1],
])
const inverse = male.read(male.json.skins[0].inverseBindMatrices)
head.inverse = keep.map((n) => {
  const i = male.json.skins[0].joints.findIndex((j) => male.json.nodes[j].name === n)
  return [...inverse.subarray(i * 16, i * 16 + 16)].map((v) => +v.toFixed(5))
})

const libraries = [await open('UAL1'), await open('UAL2')]
const clips = {
  idle: ['Idle_Loop', 12],
  run: ['Jog_Fwd_Loop', 16],
  sprint: ['Sprint_Loop', 14],
  aim: ['Pistol_Idle_Loop', 6],
  ready: ['Sword_Idle', 10],
  swing: ['Sword_Attack', 12],
  cast: ['Spell_Simple_Idle_Loop', 8],
  shamble: ['Zombie_Walk_Fwd_Loop', 18],
  lurch: ['Zombie_Run_Fwd_Loop', 14],
  zidle: ['Zombie_Idle_Loop', 12],
  bite: ['Zombie_Bite', 14],
  scratch: ['Zombie_Scratch', 14],
  pound: ['Sword_GroundPound', 14],
  sit: ['Sitting_Idle_Loop', 8],
  talk: ['Sitting_Talking_Loop', 14],
  drink: ['Drink', 16],
  cheer: ['Celebration', 20],
  dance: ['Dance_Loop', 16],
  chat: ['Idle_Talking_Loop', 14],
  fold: ['Idle_FoldArms_Loop', 10],
}
for (const [name, [title, frames]] of Object.entries(clips)) {
  const file = libraries.find((l) => l.json.animations.some((a) => a.name === title))
  const { channels, samplers } = file.json.animations.find((a) => a.name === title)
  const loop = title.endsWith('_Loop')
  const cache = new Map()
  const track = (i) => cache.get(i) ?? cache.set(i, file.read(i)).get(i)
  const data = new Int16Array(frames * (keep.length * 4 + 3))
  let length = 0
  for (let f = 0; f < frames; f++) {
    keep.forEach((bone, b) => {
      for (const path of ['rotation', ...(bone === 'pelvis' ? ['translation'] : [])]) {
        const ch = channels.find(
          (c) => file.json.nodes[c.target.node].name === bone && c.target.path === path,
        )
        const s = samplers[ch.sampler],
          times = track(s.input),
          values = track(s.output),
          n = path === 'rotation' ? 4 : 3
        length = Math.max(length, times.at(-1))
        const t = (times.at(-1) * f) / (loop ? frames : frames - 1)
        let i = 0
        while (i < times.length - 2 && times[i + 1] <= t) i++
        const k = times.length > 1 ? Math.min(1, Math.max(0, (t - times[i]) / (times[i + 1] - times[i]))) : 0
        const at = f * (keep.length * 4 + 3) + (n === 4 ? b * 4 : keep.length * 4)
        const p = values.subarray(i * n, i * n + n),
          q = times.length > 1 ? values.subarray(i * n + n, i * n + 2 * n) : p
        const flip = n === 4 && p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0 ? -1 : 1
        const mix = Array.from(p, (v, j) => v + (q[j] * flip - v) * k)
        const l = n === 4 ? Math.hypot(...mix) : 1
        mix.forEach((v, j) => (data[at + j] = Math.round((v / l) * (n === 4 ? 32767 : 10000))))
      }
    })
  }
  head.clips[name] = { frames, length: +length.toFixed(3), loop, data: store(data) }
}
const text = Buffer.from(JSON.stringify(head))
const lead = Buffer.alloc(4)
const pad = Buffer.alloc((4 - (text.length % 4)) % 4, ' ')
lead.writeUInt32LE(text.length + pad.length)
const out = Buffer.concat([lead, text, pad, ...chunks])
await writeFile('data/elenco.bin', out)
console.log('data/elenco.bin', Math.round(out.length / 1024), 'KiB')
