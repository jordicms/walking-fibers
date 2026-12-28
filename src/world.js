import * as T from 'three'
import city from '../data/casco.json' with { type: 'json' }
import { building, church, tree, plazaFurniture } from './geometry.js'
import { paintTile, tileSize, palms, line } from './paving.js'

export const yaw = -0.32,
  tilt = 0.94
export const sin = Math.sin(tilt)
const C = Math.cos(yaw),
  S = Math.sin(yaw),
  cos = Math.cos(tilt)
export function worldVector(dx, dy) {
  return [dx * C + dy * S, dy * C - dx * S]
}
export function screenVector(dx, dz) {
  return [dx * C - dz * S, dx * S + dz * C]
}

function entry(points, h, make) {
  const u = [],
    v = []
  for (const [x, z] of points) {
    const [a, b] = screenVector(x, z)
    u.push(a)
    v.push(b)
  }
  return {
    u,
    v,
    left: Math.min(...u),
    right: Math.max(...u),
    top: Math.min(...v),
    bottom: Math.max(...v),
    h,
    make,
  }
}

export class World {
  scene = new T.Scene()
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 220)
  tiles = new Map()
  entries = city.blocks.flatMap((b, i) => (b.church ? [] : [entry(b.p, b.h, () => building(b, i))]))
  constructor(canvas, overlay) {
    this.canvas = canvas
    this.overlay = overlay
    this.ctx = overlay.getContext('2d')
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true })
    if (gl) {
      this.renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true })
      this.renderer.setClearColor('#b58d82')
      this.scene.add(plazaFurniture())
      this.entries.push(
        entry(
          city.blocks.filter((b) => b.church).flatMap((b) => b.p),
          28,
          church,
        ),
      )
      for (const point of [...city.trees, ...palms]) {
        const [x, z, r] = point
        this.entries.push(
          entry(
            [
              [x - 2, z - 2],
              [x + 2, z + 2],
            ],
            5,
            () => tree(x, z, r, palms.includes(point)),
          ),
        )
      }
    } else this.fallback = canvas.getContext('2d')
    this.resize()
  }
  resize() {
    this.w = innerWidth
    this.h = innerHeight
    const ratio = Math.min(devicePixelRatio, 1.8)
    this.overlay.width = this.w * ratio
    this.overlay.height = this.h * ratio
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    this.scale = Math.max(this.w / 52, this.h / 32, Math.min(this.h / 25, this.w / 34))
    if (this.renderer) {
      this.renderer.setPixelRatio(Math.min(1.45, ratio, 1850 / this.w))
      this.renderer.setSize(this.w, this.h, false)
      const x = this.w / this.scale / 2,
        y = this.h / this.scale / 2
      Object.assign(this.camera, { left: -x, right: x, top: y, bottom: -y })
      this.camera.updateProjectionMatrix()
    } else {
      this.canvas.width = this.w
      this.canvas.height = this.h
    }
    this.lastX = null
  }
  project(p) {
    const [u, v] = screenVector(p.x - this.x, p.z - this.z)
    return [this.w / 2 + this.scale * u, this.h / 2 + this.scale * (v * sin + 0.74)]
  }
  walls = []
  // Intersect a ray from the feet towards the orthographic camera with the
  // near facades. Actors behind a roof are still visible on the radar.
  behindRoof(p) {
    const [x, z] = screenVector(p.x, p.z)
    for (const obj of this.walls) {
      if (x < obj.left || x > obj.right || z > obj.bottom) continue
      const far = z + ((obj.h * obj.mesh.scale.y - 0.7) * cos) / sin
      if (obj.top > far) continue
      const { u, v } = obj
      for (let i = 0, j = u.length - 1; i < u.length; j = i++) {
        if (u[i] > x === u[j] > x) continue
        const depth = v[j] + ((v[i] - v[j]) * (x - u[j])) / (u[i] - u[j])
        if (z < depth && depth < far) return true
      }
    }
    return false
  }
  draw(hero) {
    this.x = hero.x
    this.z = hero.z
    if (this.x === this.lastX && this.z === this.lastZ) return
    this.lastX = this.x
    this.lastZ = this.z
    const [u, v] = screenVector(this.x, this.z)
    const w = this.w / this.scale / 2,
      h = this.h / this.scale / (2 * sin)
    const c = this.fallback
    if (c) {
      c.setTransform(1, 0, 0, 1, this.w / 2, this.h / 2 + this.scale * 0.74)
      c.scale(this.scale, this.scale * sin)
      c.rotate(yaw)
      c.translate(-this.x, -this.z)
    }
    const ex = Math.abs(C) * w + Math.abs(S) * h + 2,
      ez = Math.abs(S) * w + Math.abs(C) * h + 2
    for (const tile of this.tiles.values()) tile.used = false
    const L = tileSize
    for (let x = Math.floor((this.x - ex) / L) * L; x < this.x + ex; x += L)
      for (let z = Math.floor((this.z - ez) / L) * L; z < this.z + ez; z += L) {
        const name = x + ',' + z
        if (!this.tiles.has(name)) {
          const canvas = paintTile(x, z),
            tile = { canvas }
          if (!c) {
            const map = new T.CanvasTexture(canvas)
            map.colorSpace = T.SRGBColorSpace
            const mesh = new T.Mesh(new T.PlaneGeometry(L, L), new T.MeshBasicMaterial({ map }))
            mesh.rotateX(-Math.PI / 2)
            mesh.position.set(x + L / 2, 0, z + L / 2)
            this.scene.add(mesh)
            tile.mesh = mesh
          }
          this.tiles.set(name, tile)
        }
        const tile = this.tiles.get(name)
        tile.used = true
        if (c) c.drawImage(tile.canvas, x, z, L + 0.06, L + 0.06)
      }
    for (const [key, tile] of this.tiles) {
      if (this.tiles.size <= 16) break
      if (!tile.used) {
        const m = tile.mesh
        if (m) {
          this.scene.remove(m)
          m.material.map.dispose()
          m.material.dispose()
          m.geometry.dispose()
        }
        this.tiles.delete(key)
      }
    }
    if (c) {
      for (const b of city.blocks) {
        c.beginPath()
        line(c, b.p)
        for (const loop of b.holes ?? []) line(c, loop)
        c.fillStyle = b.church ? '#435483' : '#c5644c'
        c.fill('evenodd')
        c.lineWidth = 0.21
        c.strokeStyle = '#352134'
        c.stroke()
      }
      return
    }

    this.walls.length = 0
    for (const obj of this.entries) {
      const visible =
        obj.right > u - w - 2 && obj.left < u + w + 2 && obj.bottom > v - h - 3 && obj.top < v + h + obj.h + 3
      if (!visible) {
        if (obj.mesh) obj.mesh.visible = false
        continue
      }
      if (!obj.mesh) {
        obj.mesh = obj.make()
        this.scene.add(obj.mesh)
      }
      obj.mesh.visible = true
      if (obj.u.length > 2) this.walls.push(obj)
      // Shorten walls just in front of the camera, keeping their footprint fixed.
      const lateral = Math.max(0, obj.left - u, u - obj.right)
      const depth = obj.top - v
      const edge = Math.max(lateral, depth - obj.h * 0.54, -depth - 1)
      const show = Math.min(1, Math.max(0, (edge - 0.7) / 3.2))
      obj.mesh.scale.y = (0.84 + 0.16 * show) * (0.16 + 0.84 * show)
    }
    const dx = S * cos,
      dz = C * cos
    this.camera.position.set(this.x + dx * 100, 0.74 / cos + sin * 100, this.z + dz * 100)
    this.camera.lookAt(this.x, 0.74 / cos, this.z)
    this.renderer.render(this.scene, this.camera)
  }
}
