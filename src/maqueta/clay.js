import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Smooth toy parts. Everything is merged by joint, so a whole crowd costs six draw calls per kind.
const up = new T.Vector3(0, 1, 0)
export class Clay {
  parts = {}
  part(name, pivot = [0, 0, 0]) {
    this.now = this.parts[name] ??= { pivot, list: [] }
    return this
  }
  add(color, geo, matrix) {
    const g = geo.index ? geo.toNonIndexed() : geo
    g.deleteAttribute('uv')
    const { pivot } = this.now
    g.applyMatrix4(matrix).translate(-pivot[0], -pivot[1], -pivot[2])
    const tone = new T.Color(color).toArray(),
      n = g.attributes.position.count,
      col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) col.set(tone, i * 3)
    g.setAttribute('color', new T.BufferAttribute(col, 3))
    this.now.list.push(g)
    return this
  }
  ball(color, x, y, z, rx, ry = rx, rz = rx, tilt = [0, 0, 0], detail = 1) {
    const size = Math.max(rx, ry, rz)
    const n = Math.round((size > 0.3 ? 18 : size > 0.12 ? 11 : 7) * detail)
    const m = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(...tilt)),
      new T.Vector3(rx, ry, rz),
    )
    return this.add(color, new T.SphereGeometry(1, n, Math.ceil(n * 0.7)), m)
  }
  // Rounded stick between two points. Arms, legs, eyebrows and dreadlocks.
  tube(color, a, b, r, end = r, caps = true) {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b),
      d = q.clone().sub(p)
    const m = new T.Matrix4().compose(
      p.clone().add(q).multiplyScalar(0.5),
      new T.Quaternion().setFromUnitVectors(up, d.clone().normalize()),
      new T.Vector3(1, 1, 1),
    )
    const n = r > 0.1 ? 12 : 7
    this.add(color, new T.CylinderGeometry(end, r, d.length(), n, 1, !caps ? false : true), m)
    if (caps) this.ball(color, ...a, r).ball(color, ...b, end)
    return this
  }
  // Turned profile, from bottom to top, as pairs of radius and height.
  lathe(color, points, sx = 1, sz = 1, n = 18) {
    const geo = new T.LatheGeometry(
      points.map(([r, y]) => new T.Vector2(r, y)),
      n,
    )
    return this.add(color, geo, new T.Matrix4().makeScale(sx, 1, sz))
  }
  box(color, x, y, z, w, h, d, tilt = [0, 0, 0]) {
    const m = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(...tilt)),
      new T.Vector3(1, 1, 1),
    )
    return this.add(color, new T.BoxGeometry(w, h, d), m)
  }
  ring(color, x, y, z, r, thick, tilt = [Math.PI / 2, 0, 0], sx = 1, sz = 1) {
    const m = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(...tilt)),
      new T.Vector3(sx, sz, 1),
    )
    return this.add(color, new T.TorusGeometry(r, thick, 7, 20), m)
  }
  bake() {
    const out = {}
    for (const [name, { pivot, list }] of Object.entries(this.parts))
      out[name] = { pivot, geo: mergeGeometries(list) }
    return out
  }
  solid() {
    return mergeGeometries(this.now.list)
  }
}
