import * as T from 'three'
import { Clay } from './clay.js'

const make = (draw) => {
  const c = new Clay().part('all')
  draw(c)
  return c.solid()
}
const black = '#2c2733',
  white = '#fffaf0'
// Everything that is thrown, dropped or stepped on. One metre is one metre, origin at the centre.
export const props = {
  band: (c) =>
    c
      .ring('#19b7ab', 0, 0, 0, 0.27, 0.085)
      .box('#ffffff', 0.3, 0, 0, 0.1, 0.19, 0.24)
      .box('#ff5a75', 0.355, 0, 0, 0.02, 0.1, 0.13),
  star(c) {
    const shape = new T.Shape()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 2,
        r = i % 2 ? 0.33 : 0.72
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
    }
    const geo = new T.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelSize: 0.07,
      bevelThickness: 0.07,
      bevelSegments: 2,
    })
    c.add('#ffc928', geo.translate(0, 0, -0.08), new T.Matrix4())
  },
  dash: (c) => c.box('#ffffff', 0, 0, 0, 0.62, 0.07, 0.24),
  pixel: (c) => c.box('#23c9b4', 0, 0, 0, 0.42, 0.42, 0.42).box('#c9fff4', 0, 0.02, 0, 0.26, 0.42, 0.26),
  bolt: (c) => c.tube('#ff7a3d', [-0.42, 0, 0], [0.32, 0, 0], 0.06, 0.2),
  ball(c) {
    c.ball(white, 0, 0, 0, 0.36, 0.36, 0.36)
    const f = (1 + Math.sqrt(5)) / 2,
      n = Math.hypot(1, f)
    for (const [x, y, z] of [-1, 1].flatMap((s) =>
      [-1, 1].flatMap((t) => [
        [0, s, t * f],
        [s, t * f, 0],
        [t * f, 0, s],
      ]),
    ))
      c.ball(black, (x / n) * 0.29, (y / n) * 0.29, (z / n) * 0.29, 0.1)
  },
  brick(c) {
    c.box('#e2483d', 0, 0.14, 0, 0.8, 0.3, 0.42)
    for (const x of [-0.27, 0, 0.27])
      for (const z of [-0.11, 0.11]) c.tube('#ef6a5d', [x, 0.28, z], [x, 0.36, z], 0.08, 0.08)
  },
  pizza(c) {
    c.lathe('#e0a04f', [
      [0, -0.05],
      [0.58, -0.05],
      [0.63, 0.02],
      [0.55, 0.08],
      [0, 0.05],
    ])
    c.lathe('#ffd766', [
      [0.54, 0.075],
      [0, 0.085],
    ])
    for (let i = 0; i < 6; i++)
      c.ball(
        '#d8413a',
        Math.cos(i * 1.05) * (i % 2 ? 0.36 : 0.2),
        0.085,
        Math.sin(i * 1.05) * (i % 2 ? 0.36 : 0.2),
        0.1,
        0.03,
        0.1,
      )
  },
  orange: (c) => c.ball('#ff962e', 0, 0, 0, 0.34).ball('#4f9c4a', 0.06, 0.33, 0, 0.14, 0.04, 0.08),
  harpoon: (c) =>
    c
      .tube('#dfe6ea', [-0.9, 0, 0], [0.5, 0, 0], 0.045)
      .tube('#dfe6ea', [0.55, 0, 0], [0.15, 0, 0.24], 0.045, 0.02)
      .tube('#dfe6ea', [0.55, 0, 0], [0.15, 0, -0.24], 0.045, 0.02),
  mug: (c) =>
    c
      .tube('#ffb52e', [0, -0.24, 0], [0, 0.2, 0], 0.24, 0.24, false)
      .ball(white, 0, 0.24, 0, 0.27, 0.11, 0.27)
      .ring('#ffd98a', 0.29, 0, 0, 0.13, 0.04, [0, 0, 0]),
  vinyl(c) {
    c.lathe(
      black,
      [
        [0, -0.03],
        [0.66, -0.03],
        [0.66, 0.03],
        [0, 0.03],
      ],
      1,
      1,
      28,
    )
    for (const r of [0.36, 0.48, 0.58]) c.ring('#5c5668', 0, 0.03, 0, r, 0.012)
    c.lathe('#ff5a75', [
      [0.25, 0.04],
      [0, 0.045],
    ]).ball(white, 0.13, 0.045, 0, 0.05, 0.01, 0.05)
  },
  bit: (c) => c.box('#ffffff', 0, 0, 0, 0.2, 0.05, 0.13),
  puff: (c) => c.ball('#ffffff', 0, 0, 0, 0.5),
  bottle: (c) =>
    c
      .tube('#3f8f5c', [0, 0, 0], [0, 0.26, 0], 0.09, 0.09)
      .tube('#3f8f5c', [0, 0.26, 0], [0, 0.46, 0], 0.05, 0.04)
      .box('#fff3d6', 0, 0.12, 0.02, 0.19, 0.13, 0.17),
  pigeon: (c) =>
    c
      .ball('#8f93ad', 0, 0.16, 0, 0.15, 0.13, 0.24)
      .ball('#5f8f94', 0, 0.31, 0.17, 0.09)
      .ball('#ff8a3d', 0, 0.3, 0.27, 0.03, 0.03, 0.05),
  wing: (c) => c.ball('#b6b9cc', 0.2, 0, 0, 0.24, 0.03, 0.13),
  pin: (c) => c.add('#ffc928', new T.ConeGeometry(0.24, 0.4, 14), new T.Matrix4().makeRotationX(Math.PI)),
  amp(c) {
    c.box('#39333f', 0, 1.6, 0, 1.9, 3.2, 1.4).box('#57505f', 0, 1.6, 0.71, 1.66, 2.96, 0.05)
    for (const [y, r] of [
      [0.95, 0.66],
      [2.36, 0.52],
    ]) {
      c.ball(black, 0, y, 0.74, r, r, 0.06).ring('#d9d3c6', 0, y, 0.76, r, 0.05, [0, 0, 0])
      c.ball('#ff5a75', 0, y, 0.77, r * 0.42, r * 0.42, 0.09)
    }
  },
  wreck: (c) =>
    c
      .box('#39333f', 0, 0.25, 0, 1.9, 0.5, 1.5, [0.1, 0.3, 0.06])
      .box('#57505f', 0.5, 0.6, 0.2, 0.9, 0.35, 0.7, [0.4, 0.6, 0.2])
      .ball('#ff5a75', -0.4, 0.55, 0.3, 0.3, 0.12, 0.3),
}

export const shape = (name) => () => make(props[name])

// Same shape without its colours. The attributes are shared.
function bare(geo) {
  const g = new T.BufferGeometry().setIndex(geo.index)
  for (const k of ['position', 'normal']) g.setAttribute(k, geo.getAttribute(k))
  return g
}
const matrix = new T.Matrix4(),
  colour = new T.Color()
// Immediate mode over instanced meshes. Each frame puts what it needs, nothing is retained.
export class Shelf {
  bins = new Map()
  flats = new Map()
  // The painted materials ask for an alpha mark on the danger lines, to keep them sharp.
  mark = false
  constructor(scene, material) {
    this.scene = scene
    this.material = material
    this.shadow = new T.MeshBasicMaterial({ depthFunc: T.GreaterDepth, depthWrite: false })
    this.glass = () => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide })
  }
  begin() {
    for (const bin of this.bins.values()) bin.count = 0
    for (const pool of this.flats.values()) {
      for (const m of pool) m.visible = false
      pool.n = 0
    }
  }
  bin(key, geo, behind = false) {
    const id = behind ? key + '~' : key
    if (!this.bins.has(id)) {
      const mesh = new T.InstancedMesh(geo(), behind ? this.shadow : this.material, 160)
      mesh.setColorAt(0, colour.set('white'))
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = !behind
      mesh.renderOrder = behind ? 1 : 2
      mesh.count = 0
      this.scene.add(mesh)
      this.bins.set(id, mesh)
    }
    return this.bins.get(id)
  }
  put(key, geo, m, tint = 'white', glow = 1, behind = null) {
    const mesh = this.bin(key, geo)
    if (mesh.count >= 160) return
    mesh.setMatrixAt(mesh.count, m)
    mesh.setColorAt(mesh.count++, colour.set(tint).multiplyScalar(glow))
    if (!behind) return
    const veil = this.bin(key, () => bare(mesh.geometry), true)
    if (veil.count >= 160) return
    veil.setMatrixAt(veil.count, m)
    veil.setColorAt(veil.count++, colour.set(behind))
  }
  prop(name, x, y, z, { turn = 0, tilt = 0, roll = 0, size = 1, tint, glow } = {}) {
    matrix.makeRotationFromEuler(new T.Euler(tilt, turn, roll, 'YXZ'))
    if (size !== 1) matrix.scale(new T.Vector3(size, size, size))
    matrix.setPosition(x, y, z)
    this.put(name, shape(name), matrix, tint, glow)
  }
  // Painted light on the ground: discs, rings and arcs with their own opacity.
  flat(key, geo, x, z, r, angle, tint, opacity, y = 0.07) {
    if (!this.flats.has(key)) this.flats.set(key, Object.assign([], { n: 0 }))
    const pool = this.flats.get(key)
    let mesh = pool[pool.n++]
    if (!mesh) {
      mesh = new T.Mesh(pool[0]?.geometry ?? geo().rotateX(Math.PI / 2), this.glass())
      this.scene.add(mesh)
      pool.push(mesh)
    }
    mesh.visible = true
    mesh.position.set(x, y + pool.n * 0.002, z)
    mesh.rotation.y = -angle
    mesh.scale.set(r, 1, r)
    mesh.material.color.set(tint)
    mesh.material.opacity = opacity
    const line = this.mark && opacity > 0.8
    mesh.material.blending = line ? T.CustomBlending : T.NormalBlending
    if (line) {
      mesh.material.blendSrcAlpha = T.ZeroFactor
      mesh.material.blendDstAlpha = T.OneMinusSrcAlphaFactor
    }
  }
  disc(x, z, r, tint, opacity) {
    this.flat('disc', () => new T.CircleGeometry(1, 48), x, z, r, 0, tint, opacity)
  }
  ring(x, z, r, tint, opacity, y) {
    this.flat('ring', () => new T.RingGeometry(0.93, 1, 56), x, z, r, 0, tint, opacity, y)
  }
  arc(x, z, r, angle, half, tint, opacity, y, solid = false) {
    const key = (solid ? 'fan' : 'arc') + half.toFixed(2)
    this.flat(
      key,
      () => new T.RingGeometry(solid ? 0 : 0.91, 1, 40, 1, -half, half * 2),
      x,
      z,
      r,
      angle,
      tint,
      opacity,
      y,
    )
  }
  end() {
    for (const bin of this.bins.values()) {
      bin.visible = bin.count > 0
      if (!bin.count) continue
      bin.instanceMatrix.needsUpdate = true
      bin.instanceColor.needsUpdate = true
    }
  }
}
