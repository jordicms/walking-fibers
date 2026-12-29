import * as T from 'three'
import binary from '../../data/elenco.bin'

// Realistic bodies and animations by Quaternius (CC0), packed by scripts/cast.mjs.
// They are skinned here, once per kind and frame, so that a whole crowd can share its geometry.
const { buffer, byteOffset } = binary
const long = new DataView(buffer, byteOffset).getUint32(0, true)
const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, byteOffset + 4, long)))
const base = byteOffset + 4 + long
const view = (Type, [at, n]) => new Type(buffer.slice(base + at, base + at + n * Type.BYTES_PER_ELEMENT))

export const boneId = Object.fromEntries(head.bones.map((n, i) => [n, i]))
const count = head.bones.length,
  stride = count * 4 + 3
export const clips = Object.fromEntries(
  Object.entries(head.clips).map(([name, c]) => [name, { ...c, data: view(Int16Array, c.data) }]),
)
export const meshes = Object.fromEntries(
  Object.entries(head.meshes).map(([name, m]) => {
    const p = view(Int16Array, m.pos)
    return [
      name,
      {
        pos: Float32Array.from(p, (v) => v / 10000),
        nor: Float32Array.from(view(Int8Array, m.nor), (v) => v / 127),
        joint: view(Uint8Array, m.joint),
        weight: Float32Array.from(view(Uint8Array, m.weight), (v) => v / 255),
        lods: m.lods.map((l) => view(Uint16Array, l)),
      },
    ]
  }),
)
const rest = head.rest.map(([p, q]) => ({ p: new T.Vector3(...p), q: new T.Quaternion(...q) }))
const inverse = head.inverse.map((m) => new T.Matrix4().fromArray(m))
export const bind = Object.fromEntries(
  head.bones.map((n, i) => [n, new T.Vector3().setFromMatrixPosition(inverse[i].clone().invert())]),
)

const upper = new Set(head.bones.map((n, i) => (/spine|neck|Head|clavicle|arm|hand/.test(n) ? i : -1)))
const world = head.bones.map(() => new T.Matrix4()),
  skin = head.bones.map(() => new T.Matrix4())
const q = new T.Quaternion(),
  r = new T.Quaternion(),
  one = new T.Vector3(1, 1, 1),
  spot = new T.Vector3(),
  wide = new T.Matrix4()
function turn(clip, phase, b, out) {
  const { frames, data, loop } = clip
  const at = loop ? (((phase % 1) + 1) % 1) * frames : Math.min(0.9999, Math.max(0, phase)) * (frames - 1)
  const i = Math.floor(at),
    j = loop ? (i + 1) % frames : Math.min(frames - 1, i + 1)
  const a = i * stride + b * 4,
    c = j * stride + b * 4
  out.set(data[a], data[a + 1], data[a + 2], data[a + 3])
  r.set(data[c], data[c + 1], data[c + 2], data[c + 3])
  const k = at - i,
    s = out.x * r.x + out.y * r.y + out.z * r.z + out.w * r.w < 0 ? -k : k
  out
    .set(
      out.x * (1 - k) + r.x * s,
      out.y * (1 - k) + r.y * s,
      out.z * (1 - k) + r.z * s,
      out.w * (1 - k) + r.w * s,
    )
    .normalize()
  return [i * stride + count * 4, j * stride + count * 4, k]
}
// `top` is an optional second clip for everything above the waist.
function strike([name, phase], top, big) {
  const low = clips[name],
    high = top && clips[top[0]]
  for (let b = 0; b < count; b++) {
    const parent = head.parents[b]
    if (b === 0) {
      world[b].compose(rest[b].p, rest[b].q, one)
      continue
    }
    const above = high && upper.has(b)
    const [i, j, k] = turn(above ? high : low, above ? top[1] : phase, b, q)
    spot.copy(rest[b].p)
    if (b === boneId.pelvis) {
      const { data } = low
      spot.set(
        (data[i] * (1 - k) + data[j] * k) / 10000,
        (data[i + 1] * (1 - k) + data[j + 1] * k) / 10000,
        (data[i + 2] * (1 - k) + data[j + 2] * k) / 10000,
      )
    }
    world[b].multiplyMatrices(world[parent], skin[b].compose(spot, q, one))
  }
  for (let b = 0; b < count; b++) {
    skin[b].copy(world[b])
    if (b === boneId.Head) skin[b].multiply(wide.makeScale(big, big, big))
    skin[b].multiply(inverse[b])
  }
}

// `body` comes from the wardrobe: pos, nor, joint and weight of every vertex, in the rest pose.
export function pose(body, low, top, big = 1.2, out) {
  strike(low, top, big)
  const { pos, nor, joint, weight } = body,
    n = pos.length / 3
  const P = out?.pos ?? new Float32Array(n * 3),
    N = out?.nor ?? new Int8Array(n * 4)
  const sway = low[1] * Math.PI * 2
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3],
      y = pos[i * 3 + 1],
      z = pos[i * 3 + 2],
      u = nor[i * 3],
      v = nor[i * 3 + 1],
      w = nor[i * 3 + 2]
    let X = 0,
      Y = 0,
      Z = 0,
      U = 0,
      V = 0,
      W = 0
    for (let k = 0; k < 4; k++) {
      const f = weight[i * 4 + k]
      if (!f) continue
      const e = skin[joint[i * 4 + k]].elements
      X += f * (e[0] * x + e[4] * y + e[8] * z + e[12])
      Y += f * (e[1] * x + e[5] * y + e[9] * z + e[13])
      Z += f * (e[2] * x + e[6] * y + e[10] * z + e[14])
      U += f * (e[0] * u + e[4] * v + e[8] * w)
      V += f * (e[1] * u + e[5] * v + e[9] * w)
      W += f * (e[2] * u + e[6] * v + e[10] * w)
    }
    // Capes and coat tails trail behind the run.
    const loose = body.loose?.[i] ?? 0
    if (loose) {
      Z -= loose * loose * (0.16 + 0.07 * Math.sin(sway * 2 + x * 9 - loose * 3))
      X += loose * 0.035 * Math.sin(sway + loose * 4)
    }
    P[i * 3] = X
    P[i * 3 + 1] = Y
    P[i * 3 + 2] = Z
    const l = 127 / (Math.hypot(U, V, W) || 1)
    N[i * 4] = U * l
    N[i * 4 + 1] = V * l
    N[i * 4 + 2] = W * l
  }
  return { pos: P, nor: N }
}
