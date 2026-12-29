import * as T from 'three'
import { Clay } from '../maqueta/clay.js'
import { bind, boneId, meshes } from './elenco.js'
import { undead } from '../maqueta/figures.js'

// Who is who, and what they wear in each genre. Colours above 1 shine by themselves.
const flesh = '#c98f6c',
  ink = '#1d1a22',
  bone = '#e9dfc8'
const rotten = { green: '#7f9a63', mint: '#6fa389', sage: '#94a06a', grey: '#8a9486' }

const people = {
  tu: {
    shirt: '#7d828f',
    sleeve: 2,
    pants: '#33476e',
    shoes: '#d8d2c4',
    hair: ['curls', '#3b2619'],
    beard: '#4a3021',
    trim: '#36d1b7',
  },
  fede: {
    shirt: '#1f3470',
    stripe: '#b3202e',
    sleeve: 0.62,
    pants: '#1c2850',
    leg: 0.75,
    shoes: '#22305c',
    hair: ['simpleparted', '#231814'],
    goatee: '#231814',
    trim: '#4f8fff',
  },
  david: {
    shirt: '#e8e2d4',
    sleeve: 0.62,
    pants: '#2f3b4d',
    shoes: '#e0593a',
    hair: ['buzzed', '#4c3527'],
    beard: '#77665a',
    trim: '#ff8a4a',
  },
  rafa: { shirt: '#25222c', sleeve: 0.62, pants: '#3d4252', shoes: '#d8d2c4', trim: '#ff3d55', wide: 0.014 },
  nico: {
    shirt: '#e8e2d4',
    sleeve: 0,
    pants: '#1f6c91',
    leg: 0.8,
    shoes: '#c79a46',
    hair: ['spikes', '#231814'],
    trim: '#35d6ff',
  },
  migue: {
    shirt: '#e8e2d4',
    stripe: '#25222c',
    sleeve: 0.62,
    pants: '#25222c',
    leg: 0.8,
    shoes: '#e8e2d4',
    hair: ['curls', '#251a18'],
    beard: '#3f2f29',
    belly: 0.05,
    trim: '#ff5f4a',
  },
  javier: {
    shirt: '#25222c',
    sleeve: 0.62,
    pants: '#33476e',
    shoes: '#d8d2c4',
    hair: ['curls', '#2a1c19', 1.22],
    shades: true,
    trim: '#ffd84a',
  },
  carlos: {
    shirt: '#2b3363',
    sleeve: 2,
    pants: '#9a7d57',
    shoes: '#4a3830',
    hair: ['buzzed', '#35261f'],
    beard: '#6d5d54',
    belly: 0.03,
    trim: '#b48cff',
  },
  pepe: {
    shirt: '#6f7038',
    sleeve: 2,
    pants: '#5a6875',
    shoes: '#54402f',
    hair: ['simpleparted', '#5a3c26'],
    beard: '#64472f',
    trim: '#ffa02e',
  },
  hero: {
    shirt: '#26232e',
    sleeve: 0,
    pants: '#b3332b',
    shoes: '#25222c',
    hair: ['buns', '#1e1922'],
    band: '#d62c42',
    trim: '#36d1b7',
  },
}
const horde = {
  fiber: {
    skin: rotten.green,
    shirt: '#c4483c',
    dots: '#f0c868',
    sleeve: 0.62,
    pants: '#3a6484',
    leg: 0.8,
    shoes: '#cfc7b4',
    hat: 'bucket',
    torn: 0.2,
    trim: '#ff3fa4',
  },
  roto: {
    skin: rotten.mint,
    shirt: '#d29a2c',
    hoops: ['#2c7a4c', '#b8362c'],
    sleeve: 0,
    pants: '#5f4f36',
    leg: 0.9,
    shoes: '#54402f',
    hat: 'rasta',
    torn: 0.25,
    trim: '#46ff8c',
  },
  corb: {
    skin: rotten.sage,
    shirt: '#26232c',
    bolt: '#e8b93a',
    sleeve: 0.62,
    pants: '#3a4c70',
    shoes: '#25222c',
    hair: ['long', '#5a5159'],
    beard: '#77707a',
    belly: 0.11,
    torn: 0.12,
    mug: true,
    trim: '#ffb52e',
  },
  tren: {
    skin: rotten.sage,
    shirt: '#3c86a4',
    hoops: ['#e0d4ba', '#e0d4ba'],
    sleeve: 0.62,
    pants: '#6d5f4b',
    shoes: '#4a3830',
    hat: 'cap',
    belly: 0.07,
    torn: 0.15,
    trim: '#3fd0ff',
  },
  boss: {
    skin: rotten.sage,
    shirt: '#26345f',
    sleeve: 2,
    pants: '#212b4c',
    shoes: '#1f1b22',
    hat: 'officer',
    beard: '#c7ccd2',
    belly: 0.1,
    wide: 0.03,
    buttons: true,
    trim: '#ff3d3d',
  },
  robe: {
    skin: rotten.grey,
    shirt: '#6a2434',
    sleeve: 2,
    pants: '#211d28',
    shoes: '#1f1b22',
    hair: ['long', '#2c2226'],
    guitar: true,
    trim: '#ff4fd8',
  },
}
const crowd = [
  ['#b84a50', '#33476e', ['long', '#33262b']],
  ['#3f9c92', '#6d5f4b', ['buns', '#5f3729']],
  ['#c98a30', '#3d4252', ['long', '#5f3729']],
  ['#46836c', '#33476e', ['simpleparted', '#8f552c']],
  ['#d8d2c4', '#26232c', ['buns', '#26202a']],
  ['#80639f', '#5a6875', ['long', '#a87a3f']],
]
const spec = (kind) => {
  if (people[kind]) return people[kind]
  if (horde[kind]) return horde[kind]
  const n = [...kind].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0
  const [shirt, pants, hair] = crowd[n % crowd.length]
  return { shirt, pants, hair, sleeve: n % 3 ? 0.62 : 2, shoes: '#d8d2c4', beard: n % 4 ? null : '#4a3021' }
}

const noise = (x, y, z) => {
  const s =
    Math.sin(x * 41.3 + y * 17.7) + Math.sin(y * 37.1 + z * 23.9) + Math.sin(z * 53.3 + x * 29.1 + y * 11)
  return s / 6 + 0.5
}
const along = (p, a, b) => {
  const d = b.clone().sub(a)
  return p.clone().sub(a).dot(d) / d.lengthSq()
}
const linear = new Map()
const tone = (c) => linear.get(c) ?? linear.set(c, new T.Color(c).toArray()).get(c)

class Tailor {
  pos = []
  nor = []
  col = []
  joint = []
  weight = []
  loose = []
  index = [[], []]
  mesh(name, paint, scale = 1, grow = 0) {
    const m = meshes[name],
      from = this.pos.length / 3,
      p = new T.Vector3(),
      pivot = bind.Head
    for (let i = 0; i < m.pos.length / 3; i++) {
      p.fromArray(m.pos, i * 3)
      const n = [m.nor[i * 4], m.nor[i * 4 + 1], m.nor[i * 4 + 2]]
      const { c, out = 0, dy = 0, dz = 0 } = paint(p, m.joint[i * 4], n)
      if (scale !== 1) p.sub(pivot).multiplyScalar(scale).add(pivot)
      const d = out + grow
      this.pos.push(p.x + n[0] * d, p.y + n[1] * d + dy, p.z + n[2] * d + dz)
      this.nor.push(...n)
      this.col.push(...c)
      this.loose.push(0)
      for (let k = 0; k < 4; k++) {
        this.joint.push(m.joint[i * 4 + k])
        this.weight.push(m.weight[i * 4 + k])
      }
    }
    for (const l of [0, 1]) for (const v of m.lods[l] ?? m.lods[0]) this.index[l].push(v + from)
  }
  // Rigid pieces modelled around a joint. With `limb`, +Y runs along the arm and +Z out of the palm.
  prop(bone, draw, { limb, shine = 0, loose } = {}) {
    const clay = new Clay().part('all')
    draw(clay)
    const geo = clay.solid(),
      from = this.pos.length / 3
    const m = new T.Matrix4().setPosition(bind[bone])
    if (limb) {
      const dir = bind[bone].clone().sub(bind[limb]).normalize()
      m.compose(
        bind[bone],
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir),
        new T.Vector3(1, 1, 1),
      )
    }
    geo.applyMatrix4(m)
    const { position, normal, color } = geo.attributes
    const n = position.count,
      b = boneId[bone]
    for (let i = 0; i < n; i++) {
      this.pos.push(position.getX(i), position.getY(i), position.getZ(i))
      this.nor.push(normal.getX(i), normal.getY(i), normal.getZ(i))
      const k = shine || 1
      this.col.push(color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k)
      this.joint.push(b, 0, 0, 0)
      this.weight.push(1, 0, 0, 0)
      this.loose.push(loose ? loose(position.getY(i)) : 0)
      for (const l of [0, 1]) this.index[l].push(from + i)
    }
  }
  // Cloth hanging from the shoulders down to `low` metres above the ground.
  cape(color, low, { width = 0.26, lining = color, ragged = 0, hood } = {}) {
    const top = bind.spine_03.y + 0.17,
      rows = 9,
      cols = 9,
      from = this.pos.length / 3
    for (const face of [1, -1])
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const u = (i / cols) * 2 - 1,
            v = j / rows
          const reach = width * (0.82 + v * 0.55),
            fold = Math.sin(i * 2.1) * 0.022 * v
          const a = u * 1.35
          const cut = j === rows ? ragged * (((i * 7) % 5) / 5) : 0
          this.pos.push(
            Math.sin(a) * reach,
            top - v * (top - low) + cut - Math.abs(u) ** 3 * 0.05 * (1 - v),
            0.02 - Math.cos(a) * (0.16 + v * 0.13) - fold - face * 0.004,
          )
          this.nor.push(Math.sin(a) * face, 0.15 * face, -Math.cos(a) * face)
          const shade = 0.72 + 0.28 * Math.cos(i * 2.1)
          this.col.push(...tone(face > 0 ? color : lining).map((c) => c * shade))
          const w = Math.min(1, v * 1.6)
          this.joint.push(boneId.spine_03, boneId.pelvis, 0, 0)
          this.weight.push(1 - w, w, 0, 0)
          this.loose.push(v)
        }
    const n = (rows + 1) * (cols + 1)
    for (const l of [0, 1])
      for (const s of [0, 1])
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < cols; i++) {
            const a = from + s * n + j * (cols + 1) + i,
              b = a + 1,
              c = a + cols + 1,
              d = c + 1
            this.index[l].push(...(s ? [a, b, c, b, d, c] : [a, c, b, b, c, d]))
          }
    if (hood)
      this.prop('neck_01', (k) =>
        k.ball(color, 0, 0.0, -0.05, 0.15, 0.075, 0.13).ball(color, 0, 0.045, -0.1, 0.1, 0.09, 0.09),
      )
  }
  done() {
    const n = this.pos.length / 3
    const Index = n > 65535 ? Uint32Array : Uint16Array
    return {
      pos: Float32Array.from(this.pos),
      nor: Float32Array.from(this.nor),
      joint: Uint8Array.from(this.joint),
      weight: Float32Array.from(this.weight),
      loose: Float32Array.from(this.loose),
      color: new T.BufferAttribute(Float32Array.from(this.col), 3),
      index: this.index.map((l) => new T.BufferAttribute(Index.from(l), 1)),
    }
  }
}

const hats = {
  bucket: (c, { hat = '#d8a62e', trim }) =>
    c
      .lathe(hat, [
        [0.19, 0.105],
        [0.195, 0.115],
        [0.132, 0.165],
        [0.112, 0.245],
        [0.09, 0.262],
        [0, 0.266],
      ])
      .lathe(trim, [
        [0.137, 0.162],
        [0.137, 0.172],
        [0.129, 0.194],
        [0.12, 0.194],
      ]),
  rasta(c) {
    for (let i = 0; i < 13; i++) {
      const a = Math.PI * (0.95 + i * 0.092),
        x = Math.cos(a) * 0.1,
        z = Math.sin(a) * 0.1 + 0.01
      c.tube('#33231d', [x, 0.13, z], [x * 1.5, -0.13 + (i % 3) * 0.035, z * 1.55], 0.021, 0.013)
    }
    c.ball('#2c7a4c', 0, 0.205, -0.035, 0.128, 0.092, 0.14)
      .ring('#d29a2c', 0, 0.178, -0.005, 0.112, 0.021, [Math.PI / 2 - 0.15, 0, 0], 1, 1.12)
      .ring('#b8362c', 0, 0.15, 0.004, 0.112, 0.021, [Math.PI / 2 - 0.15, 0, 0], 1, 1.12)
  },
  cap: (c) =>
    c
      .ball('#b8362c', 0, 0.17, 0, 0.115, 0.085, 0.128)
      .ball('#8f241e', 0, 0.155, 0.13, 0.085, 0.012, 0.075, [0.18, 0, 0]),
  officer: (c, { trim }) =>
    c
      .lathe('#26345f', [
        [0.115, 0.13],
        [0.118, 0.175],
        [0.175, 0.225],
        [0.165, 0.245],
        [0, 0.255],
      ])
      .lathe(trim, [
        [0.119, 0.137],
        [0.121, 0.15],
        [0.121, 0.166],
      ])
      .ball('#e8b93a', 0, 0.195, 0.145, 0.024, 0.026, 0.012)
      .ball('#16131a', 0, 0.128, 0.125, 0.09, 0.012, 0.06, [0.35, 0, 0]),
}
// What each one carries in the right hand. +Y continues the forearm.
const tools = {
  tu: (c, g) =>
    c
      .box(ink, 0, 0.1, 0.03, 0.17, 0.06, 0.1)
      .ball(g, -0.05, 0.1, 0.085, 0.02)
      .ball('#ff5a4f', 0.05, 0.1, 0.085, 0.02),
  nico: (c) =>
    c
      .tube('#aeb9c0', [0, 0.09, -0.55], [0, 0.09, 0.95], 0.014)
      .tube('#dfe6ea', [0, 0.09, 0.95], [0, 0.2, 0.78], 0.012)
      .tube('#dfe6ea', [0, 0.09, 0.95], [0, -0.02, 0.78], 0.012),
  migue: (c) => c.box('#b8362c', 0, 0.11, 0.02, 0.2, 0.12, 0.13),
  pepe: (c) => c.ball('#ff8a1e', 0, 0.12, 0.02, 0.07),
  javier: (c) =>
    c
      .lathe('#c98a3a', [
        [0, 0.1],
        [0.17, 0.1],
        [0.18, 0.12],
        [0, 0.125],
      ])
      .lathe('#ffce54', [
        [0.155, 0.123],
        [0, 0.128],
      ]),
  hero(c) {
    c.tube('#b8362c', [0, 0.08, -0.05], [0, 0.08, 0.1], 0.045)
    c.add(
      '#efe7d6',
      new T.CylinderGeometry(0.13, 0.045, 0.24, 14, 1, true),
      new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.08, 0.2),
    )
  },
  boss: (c) =>
    c
      .box('#c7ccd2', 0, 0.1, 0.1, 0.04, 0.04, 0.34, [0.16, 0, 0])
      .box('#c7ccd2', 0, 0.1, 0.1, 0.04, 0.04, 0.34, [-0.16, 0, 0]),
  sword: (c, g) =>
    c
      .tube('#3a2a22', [0, 0.09, -0.09], [0, 0.09, 0.06], 0.016)
      .box('#a8883e', 0, 0.09, 0.07, 0.17, 0.03, 0.03)
      .box(g, 0, 0.09, 0.48, 0.05, 0.012, 0.8),
}

function hands(t, kind, s, theme) {
  const draw = tools[kind]
  if (draw) t.prop('hand_r', (c) => draw(c, s.trim), { limb: 'lowerarm_r' })
  if (s.mug)
    t.prop(
      'hand_r',
      (c) =>
        c
          .tube('#e09a24', [0, 0.03, 0.05], [0, 0.17, 0.05], 0.05, 0.05, false)
          .ball('#f5ecd8', 0, 0.18, 0.05, 0.055, 0.025, 0.055)
          .ring('#e8c886', -0.07, 0.1, 0.05, 0.035, 0.01, [0, 0, 0]),
      { limb: 'lowerarm_r' },
    )
  if (s.guitar)
    t.prop('spine_02', (c) => {
      const neon = theme.genre === 'cyber' ? s.trim : '#b8362c'
      c.ball(neon, -0.08, -0.05, 0.2, 0.17, 0.13, 0.03, [0, 0, 0.3]).ball(
        neon,
        0.09,
        0.0,
        0.2,
        0.12,
        0.1,
        0.028,
        [0, 0, 0.3],
      )
      c.tube('#3a2a22', [0.1, 0.02, 0.215], [0.6, 0.2, 0.2], 0.018).box(
        '#3a2a22',
        0.64,
        0.215,
        0.2,
        0.12,
        0.05,
        0.02,
        [0, 0, 0.35],
      )
    })
}

// Extra clothes for each genre, over the everyday ones.
const genres = {
  // Capes, iron shoulders and leather. The dead are pale and their eyes burn.
  gothic(t, s, dead) {
    if (dead) {
      if (s.belly > 0.09) pads(t, '#3d3a40', '#6b5a3a', 1.15)
      return
    }
    t.cape(s.trimDark, 0.3, { ragged: 0.16, lining: '#2a1a1c', hood: true })
    pads(t, '#5d5f6a', '#a8883e', 1)
    belt(t, '#3a2a1e', '#a8883e')
    bracers(t, '#4a4650')
  },
  quest(t, s, dead) {
    if (dead) return
    t.cape(s.trimDark, 0.62, { lining: '#d8c9a4', hood: true })
    belt(t, '#5f4228', '#c9a14a')
    t.prop('spine_02', (c) =>
      c
        .tube('#5f4228', [-0.16, 0.2, 0.1], [0.15, -0.14, 0.135], 0.018)
        .tube('#5f4228', [-0.16, 0.2, -0.13], [0.15, -0.14, -0.12], 0.018),
    )
    bracers(t, '#6b4a2c')
    t.prop('spine_03', (c) => c.ball('#c9a14a', 0.0, 0.12, 0.15, 0.028, 0.028, 0.016))
  },
  // Visors, light tape and implants.
  cyber(t, s, dead) {
    const g = s.trim
    if (!dead) {
      t.prop(
        'Head',
        (c) =>
          c.lathe(
            g,
            [
              [0.107, 0.075],
              [0.112, 0.09],
              [0.107, 0.105],
            ],
            0.88,
            1.02,
          ),
        { shine: 3 },
      )
      t.prop('spine_03', (c) => c.ring('#15141b', 0, 0.17, -0.01, 0.1, 0.035, [Math.PI / 2 - 0.25, 0, 0]))
      pads(t, '#23222c', '#3a3a48', 0.72)
    } else t.prop('Head', (c) => c.ball(g, 0.04, 0.1, 0.1, 0.026), { shine: 4 })
    for (const side of ['l', 'r'])
      t.prop(
        'lowerarm_' + side,
        (c) =>
          c
            .ring(g, 0, 0.12, 0, 0.052, 0.008, [Math.PI / 2, 0, 0])
            .ring(g, 0, 0.16, 0, 0.05, 0.008, [Math.PI / 2, 0, 0]),
        { limb: 'upperarm_' + side, shine: dead ? 1.6 : 3 },
      )
    t.prop(
      'spine_02',
      (c) =>
        c
          .tube(g, [-0.02, -0.1, -0.135], [-0.02, 0.22, -0.15], 0.01)
          .tube(g, [0.02, -0.1, -0.135], [0.02, 0.22, -0.15], 0.01),
      { shine: dead ? 1.4 : 3 },
    )
  },
  // Laurels, gold and a sash across the chest.
  myth(t, s, dead) {
    if (dead) return
    t.cape(s.trimDark, 0.72, { width: 0.22, lining: '#e8b93a' })
    t.prop('Head', (c) => {
      for (let i = 0; i < 12; i++) {
        const a = -0.9 + (i / 11) * (Math.PI + 1.8)
        c.ball(
          '#f5c53a',
          Math.cos(a) * 0.112,
          0.155 + (i % 2) * 0.022,
          Math.sin(a) * -0.12,
          0.034,
          0.014,
          0.014,
          [0, a, 0.4],
        )
      }
    })
    t.prop('spine_02', (c) =>
      c
        .tube('#f5c53a', [-0.17, 0.22, 0.09], [0.16, -0.12, 0.14], 0.026)
        .tube('#f5c53a', [-0.17, 0.22, -0.13], [0.16, -0.12, -0.12], 0.026),
    )
    bracers(t, '#e8a52c')
    pads(t, '#e8a52c', '#fff0b0', 0.7, true)
  },
}
function pads(t, metal, rim, k, one) {
  for (const [side, s] of [
    ['l', 1],
    ['r', -1],
  ]) {
    if (one && s < 0) continue
    t.prop('upperarm_' + side, (c) =>
      c
        .ball(metal, 0, 0.035 * k, 0, 0.1 * k, 0.07 * k, 0.1 * k, [0, 0, -s * 0.5])
        .ball(metal, s * 0.045 * k, -0.025 * k, 0, 0.09 * k, 0.05 * k, 0.09 * k, [0, 0, -s * 0.8])
        .ring(rim, s * 0.02, 0.0, 0, 0.098 * k, 0.011, [Math.PI / 2, s * 0.5, 0]),
    )
  }
}
function belt(t, leather, metal) {
  t.prop('pelvis', (c) =>
    c
      .ring(leather, 0, 0.1, -0.01, 0.155, 0.024, [Math.PI / 2, 0, 0], 1.02, 0.86)
      .box(metal, 0, 0.1, 0.135, 0.07, 0.06, 0.025),
  )
}
function bracers(t, tone) {
  for (const side of ['l', 'r'])
    t.prop(
      'lowerarm_' + side,
      (c) =>
        c.lathe(tone, [
          [0.05, 0.07],
          [0.058, 0.09],
          [0.046, 0.21],
          [0.04, 0.22],
        ]),
      { limb: 'upperarm_' + side },
    )
}

export function dress(kind, theme) {
  const dead = undead(kind),
    s = { ...spec(kind) }
  const { genre, tint = (c) => c } = theme
  const mix = (a, b, k) => '#' + new T.Color(a).lerp(new T.Color(b), k).getHexString()
  s.trim ??= '#ffd84a'
  s.trimDark = mix(s.trim, '#2a1420', genre === 'myth' ? 0.35 : 0.62)
  const t = new Tailor()
  const paintSkin = tone(tint(s.skin ?? flesh, 'skin')),
    shirt = tone(tint(s.shirt, 'cloth')),
    pants = tone(tint(s.pants, 'cloth')),
    shoes = tone(tint(s.shoes, 'cloth'))
  const fancy = Object.fromEntries(['stripe', 'dots'].map((k) => [k, s[k] && tone(tint(s[k], 'cloth'))]))
  const hoops = s.hoops?.map((c) => tone(tint(c, 'cloth')))
  const sleeve = genre === 'gothic' && !dead ? Math.max(s.sleeve, 1.6) : s.sleeve,
    leg = genre === 'gothic' || genre === 'quest' ? (dead ? (s.leg ?? 2) : 2) : (s.leg ?? 2)
  const name = Object.keys(boneId),
    waist = bind.pelvis.y + 0.005,
    neck = bind.neck_01
  const mouth = new T.Vector3(0, bind.Head.y + 0.035, 0.1)
  t.mesh('body', (p, b) => {
    const bone = name[b],
      side = bone.at(-1),
      n = noise(p.x, p.y, p.z)
    let c = paintSkin,
      out = 0,
      dz = 0
    const cloth = (colour, thick) => {
      if (dead && s.torn && n > 1 - s.torn * 1.3) return
      c = colour.map((v) => v * (0.82 + 0.3 * n))
      out = thick
    }
    if (/spine|clavicle|pelvis/.test(bone)) {
      if (p.y > waist) {
        const bare =
          Math.hypot(p.x, p.z - neck.z - 0.02) < 0.082 && p.y > neck.y - 0.05 - Math.max(0, p.z) * 0.3
        if (!bare && !(s.sleeve === 0 && (Math.abs(p.x) > 0.16 || p.y > neck.y))) {
          let colour = shirt
          if (fancy.stripe && Math.floor((p.x + 5.03) / 0.062) % 2) colour = fancy.stripe
          if (fancy.dots && Math.sin(p.x * 62 + p.y * 20) * Math.sin(p.y * 58 + p.z * 25) > 0.42)
            colour = fancy.dots
          if (hoops) {
            const v = p.y - waist
            if (v > 0.1 && v < 0.17) colour = hoops[0]
            else if (v > 0.2 && v < 0.27) colour = hoops[1]
          }
          cloth(colour, 0.014 + (s.wide ?? 0))
        }
        // Beer bellies.
        const round = Math.max(0, 1 - Math.abs(p.y - waist - 0.13) / 0.24)
        if (s.belly && p.z > -0.02) dz = s.belly * 1.6 * round * Math.max(0, 1 - Math.abs(p.x) / 0.2)
        if (s.belly) out += s.belly * 0.35 * round
      } else cloth(pants, 0.013)
    } else if (/upperarm|lowerarm/.test(bone)) {
      const low = bone.startsWith('lower')
      const k = low
        ? 1 + along(p, bind['lowerarm_' + side], bind['hand_' + side])
        : along(p, bind['upperarm_' + side], bind['lowerarm_' + side])
      if (k < sleeve - 0.04) cloth(fancy.stripe ?? shirt, 0.013)
    } else if (/thigh|calf/.test(bone)) {
      const low = bone.startsWith('calf')
      const k = low
        ? 1 + along(p, bind['calf_' + side], bind['foot_' + side])
        : along(p, bind['thigh_' + side], bind['calf_' + side])
      if (k < leg + 0.02) cloth(pants, 0.013 + (low ? 0.012 * Math.max(0, k - 1.5) : 0))
      if (genre !== 'myth' && leg === 2 && k > 1.55 && (genre === 'gothic' || genre === 'quest') && !dead) {
        c = tone('#33241b')
        out = 0.024
      }
    } else if (/foot|ball/.test(bone)) {
      c = shoes
      out = 0.014
    } else if (dead && bone === 'Head') {
      const d = p.distanceTo(mouth)
      if (d < 0.055) c = tone('#4a0f12').map((v) => v * (0.6 + n))
    }
    if (c === paintSkin) c = c.map((v) => v * (dead ? 0.62 + 0.7 * n : 0.92 + 0.12 * n))
    return { c, out, dz }
  })
  const hair = tone(tint(s.hair?.[1] ?? '#2a1c19', 'hair'))
  if (kind !== 'rafa' || dead) t.mesh('brows', () => ({ c: hair }))
  const eye = theme.eyes && dead ? tone(theme.eyes).map((v) => v * 5) : null
  t.mesh(
    'eyes',
    (p, b, n) => ({ c: eye ?? (n[2] > 0.86 ? tone('#241a18') : tone('#e4ded2')) }),
    1,
    dead ? 0.002 : 0,
  )
  if (s.hair) {
    const [cut, , big = 1] = s.hair
    if (cut === 'long' || cut === 'buns') t.mesh('buzzed', () => ({ c: hair }), 1.03)
    if (meshes[cut])
      t.mesh(cut, (p, b, n) => ({ c: hair.map((v) => v * (0.7 + 0.5 * noise(p.x * 3, p.y, p.z * 3))) }), 1.02)
    else {
      t.mesh('buzzed', () => ({ c: hair }), 1.03)
      t.prop('Head', (c) => {
        const colour = tint(s.hair[1], 'hair')
        if (cut === 'spikes')
          for (let i = 0; i < 16; i++) {
            const a = i * 2.4,
              r = 0.03 + 0.012 * (i % 6)
            c.tube(
              colour,
              [Math.cos(a) * r, 0.165, Math.sin(a) * r],
              [Math.cos(a) * r * 1.9, 0.245 - r * 0.4, Math.sin(a) * r * 1.9 + 0.02],
              0.028,
              0.006,
            )
          }
        else
          for (let i = 0; i < 34; i++) {
            const y = 1 - (i / 33) * 1.15,
              r = Math.sqrt(Math.max(0, 1 - y * y)),
              a = i * 2.4
            const z = Math.sin(a) * r
            if (y < 0.35 && z > 0.35) continue
            c.ball(
              colour,
              Math.cos(a) * r * 0.088 * big,
              0.115 + y * 0.088 * big,
              z * 0.105 * big - 0.008,
              0.032 * big,
            )
          }
      })
    }
  }
  if (s.beard) t.mesh('beard', () => ({ c: tone(tint(s.beard, 'hair')) }), 1.02, 0.003)
  if (s.goatee)
    t.prop('Head', (c) => {
      const g = tint(s.goatee, 'hair')
      c.ball(g, 0, -0.012, 0.098, 0.022, 0.024, 0.014)
      for (const x of [-1, 1]) c.ball(g, x * 0.02, 0.043, 0.112, 0.024, 0.008, 0.01, [0, x * 0.4, -x * 0.3])
    })
  if (s.shades)
    t.prop('Head', (c) =>
      c
        .ball(ink, -0.034, 0.088, 0.1, 0.032, 0.022, 0.014)
        .ball(ink, 0.034, 0.088, 0.1, 0.032, 0.022, 0.014)
        .tube(ink, [-0.075, 0.09, 0.07], [0.075, 0.09, 0.07], 0.006),
    )
  if (s.band)
    t.prop('Head', (c) =>
      c.ring(tint(s.band, 'cloth'), 0, 0.14, 0, 0.1, 0.014, [Math.PI / 2 - 0.1, 0, 0], 1, 1.12),
    )
  if (s.hat) t.prop('Head', (c) => hats[s.hat](c, { trim: s.trim }), { shine: genre === 'cyber' ? 1.15 : 0 })
  if (s.buttons)
    t.prop('spine_02', (c) =>
      [-0.08, 0.02, 0.12].forEach((y) => c.ball('#e8b93a', 0, y, 0.27 - Math.abs(y + 0.03) * 0.5, 0.018)),
    )
  if (s.bolt)
    t.prop('spine_03', (c) =>
      c
        .box(s.bolt, 0, 0, 0.175, 0.04, 0.13, 0.02, [0, 0, 0.4])
        .box(s.bolt, 0.015, -0.08, 0.2, 0.04, 0.11, 0.02, [0, 0, 0.4]),
    )
  for (const side of ['l', 'r'])
    t.prop('foot_' + side, (c) =>
      c
        .ball(tint(s.shoes, 'cloth'), 0, -0.045, 0.115, 0.055, 0.045, 0.125)
        .ball(tint(s.shoes, 'cloth'), 0, -0.02, 0.01, 0.05, 0.065, 0.065)
        .box('#1a171d', 0, -0.082, 0.08, 0.1, 0.02, 0.27),
    )
  hands(t, kind, s, theme)
  genres[genre]?.(t, s, dead)
  return t.done()
}
