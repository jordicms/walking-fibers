import * as T from 'three'
import city from '../data/casco.json' with { type: 'json' }
import { stage, footprint, campanar } from './locations.js'
import { concertStage, terrace, cafe, loadSigns, monument, paintedWall, streetBuilding } from './facades.js'
import { parkedCar } from './cars.js'
import { church, tree, plazaFurniture } from './geometry.js'
import { look } from './look.js'
import { paintTile, tileSize, palms, line } from './paving.js'

const defaultYaw = -0.32
let tilt = 0.94
export let yaw = defaultYaw
export let sin = Math.sin(tilt)
let C = Math.cos(yaw),
  S = Math.sin(yaw)
let cos = Math.cos(tilt)
function setTilt(angle) {
  tilt = angle
  sin = Math.sin(tilt)
  cos = Math.cos(tilt)
}
export function worldVector(dx, dy) {
  return [dx * C + dy * S, dy * C - dx * S]
}
export function screenVector(dx, dz) {
  return [dx * C - dz * S, dx * S + dz * C]
}

const point = new T.Vector3()
function entry(points, h, make, decor = false) {
  const obj = { points, h, make, decor }
  projectBounds(obj)
  return obj
}
function projectBounds(obj) {
  const { points } = obj
  const u = [],
    v = []
  for (const [x, z] of points) {
    const [a, b] = screenVector(x, z)
    u.push(a)
    v.push(b)
  }
  Object.assign(obj, {
    u,
    v,
    left: Math.min(...u),
    right: Math.max(...u),
    top: Math.min(...v),
    bottom: Math.max(...v),
  })
  if (obj.parts) for (const part of obj.parts) projectBounds(part)
}

// Group multi-plot buildings for cutaways. Keep each footprint for occlusion.
function cityEntries() {
  const entries = [],
    groups = new Map()
  for (const [i, b] of city.blocks.entries()) {
    const name = b.civic || (b.church ? 'church' : b.mural != null ? 'mural' : null)
    if (!name) entries.push(entry(b.p, b.h, () => streetBuilding(b, i)))
    else {
      if (!groups.has(name)) groups.set(name, [])
      groups.get(name).push(b)
    }
  }
  for (const [name, blocks] of groups) {
    const height = (b) => (b.church ? 28 : b.civic === 'moll' ? 6.7 : b.h)
    const make = () => {
      if (name === 'church') return church()
      if (name !== 'mural') return monument(name, blocks)
      const group = paintedWall()
      for (const block of blocks) group.add(streetBuilding(block, city.blocks.indexOf(block)))
      return group
    }
    const obj = entry(
      blocks.flatMap((b) => b.p),
      Math.max(...blocks.map(height)),
      make,
    )
    obj.parts = blocks.map((b) => entry(b.p, height(b)))
    entries.push(obj)
  }
  city.streetscape.canopies.forEach(({ p: [x, z] }, i) => {
    entries.push(
      entry(
        [
          [x - 5, z - 5],
          [x + 5, z + 5],
        ],
        3.3,
        () => cafe(i),
        true,
      ),
    )
  })
  for (const car of city.cars) entries.push(entry(car.p, 1.58, () => parkedCar(car), true))
  entries.push(entry(footprint.p, 7.3, () => concertStage(stage), true))
  entries.push(
    entry(
      [
        [campanar.x - 15, campanar.z - 16],
        [campanar.x + 7, campanar.z + 12],
      ],
      1.5,
      terrace,
      true,
    ),
  )
  return entries
}

// Project the same city into a low orthographic camera for the walking tour.
// Remove only foreground blocks between the camera and the selected street.
// The menu shows a rectangular piece of the town, cut out like a model.
function inBox({ x, z, a, u, v }, [px, pz]) {
  const ca = Math.cos(a),
    sa = Math.sin(a)
  return Math.abs((px - x) * ca - (pz - z) * sa) <= u && Math.abs((px - x) * sa + (pz - z) * ca) <= v
}
function inView(obj, stop, w, h) {
  const { x, z, a, front, box } = stop
  if (box) {
    // `open` leaves the ground in front of the camera clear of buildings.
    const line = box.open ?? Infinity
    return obj.points.every(
      (p) => inBox(box, p) && (p[0] - x) * Math.sin(a) + (p[1] - z) * Math.cos(a) < line,
    )
  }
  const ca = Math.cos(a),
    sa = Math.sin(a)
  let left = Infinity,
    right = -Infinity,
    near = -Infinity,
    far = Infinity
  for (const [px, pz] of obj.points) {
    const u = (px - x) * ca - (pz - z) * sa,
      v = (px - x) * sa + (pz - z) * ca
    left = Math.min(left, u)
    right = Math.max(right, u)
    near = Math.max(near, v)
    far = Math.min(far, v)
  }
  if (right < -w - 2 || left > w + 2 || near < -h - 4 || far > h + obj.h * 3) return false
  if (stop.id === 'concierto' && far > 4) return false
  if (obj.decor === 'tree' && stop.id === 'bayer' && near > 3) return false
  return obj.decor || far <= front || far > front + obj.h / Math.tan(stop.tilt)
}

// The roof cutaway is the one camera-dependent part of the static street.
function roofScale(obj, u, v) {
  const lateral = Math.max(0, obj.left - u, u - obj.right)
  const depth = obj.top - v
  const edge = Math.max(lateral, depth - (obj.h * 0.74 * cos) / sin, -depth - 1)
  const show = Math.min(1, Math.max(0, (edge - 0.7) / 3.2))
  return (0.84 + 0.16 * show) * (0.16 + 0.84 * show)
}

export class World {
  cutaways = []
  scene = new T.Scene()
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 220)
  tiles = new Map()
  entries = cityEntries()
  visitCamera = this.camera.clone()
  constructor(canvas, overlay, light = false) {
    setTilt(look.tilt)
    this.light = light
    this.canvas = canvas
    this.overlay = overlay
    this.ctx = overlay.getContext('2d')
    // The only draw to the screen is a full-screen pixel grid. All geometry
    // goes to a separate texture, so multisampling the screen adds no detail.
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false })
    this.renderer = new T.WebGLRenderer({ canvas, context: gl })
    this.renderer.setClearColor(look.sky)
    // The rig lights the scene and develops the picture, actors included.
    this.rig = look.rig(this)
    this.scene.add(plazaFurniture())
    const refresh = () => {
      this.lastX = null
      if (this.stop) this.visit(this.stop)
    }
    loadSigns(refresh)
    canvas.addEventListener('webglcontextrestored', refresh)
    for (const { points, h, make } of look.furniture()) this.entries.push(entry(points, h, make, true))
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
          'tree',
        ),
      )
    }
    this.resize()
  }
  orient(angle = defaultYaw) {
    if (yaw === angle) return
    yaw = angle
    C = Math.cos(yaw)
    S = Math.sin(yaw)
    for (const obj of this.entries) projectBounds(obj)
    this.lastX = null
  }
  rotate(step) {
    this.orient(yaw + (step * Math.PI) / 2)
  }
  resize() {
    this.w = innerWidth
    this.h = innerHeight
    this.canvas.style.transform = 'none'
    this.baseScale = this.scale = Math.max(this.w / 52, this.h / 32, Math.min(this.h / 25, this.w / 34))
    this.rig.resize()
    this.setLens()
    this.lastX = null
  }
  // Size of the rendered area in CSS pixels. The rig rounds it to whole art pixels.
  get lens() {
    return this.rig.lens
  }
  setLens() {
    const x = this.lens[0] / 2 / this.scale,
      y = this.lens[1] / 2 / this.scale
    Object.assign(this.camera, { left: -x, right: x, top: y, bottom: -y })
    this.camera.updateProjectionMatrix()
  }
  // Screen position of any point, also in the low camera of the walking tour.
  place(x, y, z) {
    const p = point.set(x, y, z).project(this.view)
    return [(this.w + p.x * this.lens[0]) / 2, (this.h - p.y * this.lens[1]) / 2]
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
  visit(stop) {
    this.ctx.clearRect(0, 0, this.w, this.h)
    this.draw(stop, stop)
    this.rig.wipe()
    this.rig.begin(stop.x, stop.z, 60)
    this.rig.render()
  }
  draw(hero, stop = null, scaleOverride = this.baseScale, pan = 0) {
    if (this.scale !== scaleOverride) {
      this.scale = scaleOverride
      this.setLens()
      this.lastX = null
    }
    if (this.stop !== stop || (stop && stop.id !== 'concierto')) this.lastX = null
    this.stop = stop
    // Entering and leaving the cut-out model of the menu.
    const set = stop?.box ?? null
    if (this.set !== set) {
      this.leave?.()
      this.leave = stop?.enter?.(this)
      this.set = set
    }
    this.x = hero.x + pan * C
    this.z = hero.z - pan * S
    this.rig.snap(stop)
    if (this.x === this.lastX && this.z === this.lastZ) return
    this.rig.cityDirty = true
    const [u, v] = screenVector(this.x, this.z)
    this.lastX = this.x
    this.lastZ = this.z
    const camera = stop ? this.visitCamera : this.camera
    const angle = stop?.a ?? yaw,
      elevation = stop?.tilt ?? tilt
    const sa = Math.sin(angle),
      ca = Math.cos(angle),
      ce = Math.cos(elevation),
      se = Math.sin(elevation)
    const y = stop?.y ?? 0.74 / cos
    const span = stop && (this.w < this.h ? (stop.portrait ?? stop.width * 0.7) : stop.width)
    const scale = stop ? Math.min(this.w / span, this.h / stop.height) : this.scale
    const w = this.lens[0] / 2 / scale,
      halfH = this.lens[1] / 2 / scale
    const h = (halfH + (stop ? y * ce : 0)) / se
    if (stop) {
      Object.assign(camera, { left: -w, right: w, top: halfH, bottom: -halfH })
      camera.updateProjectionMatrix()
    }
    // In the tour, hide the shadows and outlines of cutaway buildings as well.
    const hidden = stop ? new Set() : null
    if (stop) {
      for (const obj of this.entries) {
        obj.onTour = inView(obj, stop, w, h)
        if (!obj.onTour) {
          if (obj.parts) for (const part of obj.parts) hidden.add(part.points)
          else hidden.add(obj.points)
        }
      }
    }
    const reach = set && Math.hypot(set.u, set.v)
    const ex = reach ?? Math.abs(ca) * w + Math.abs(sa) * h + 2,
      ez = reach ?? Math.abs(sa) * w + Math.abs(ca) * h + 2
    const { x: midX, z: midZ } = set ?? this
    for (const tile of this.tiles.values()) {
      tile.used = false
      tile.mesh.visible = false
    }
    const L = tileSize
    for (let x = Math.floor((midX - ex) / L) * L; x < midX + ex; x += L)
      for (let z = Math.floor((midZ - ez) / L) * L; z < midZ + ez; z += L) {
        const res = look.res
        const name = (stop?.id ?? '') + res + ':' + x + ',' + z
        if (!this.tiles.has(name)) {
          const map = new T.CanvasTexture(paintTile(x, z, hidden, res))
          map.colorSpace = T.SRGBColorSpace
          const mesh = new T.Mesh(new T.PlaneGeometry(L, L), look.sheet({ map }, 'ground'))
          mesh.rotateX(-Math.PI / 2)
          mesh.position.set(x + L / 2, 0, z + L / 2)
          this.scene.add(mesh)
          this.tiles.set(name, { mesh })
        }
        const tile = this.tiles.get(name)
        tile.used = true
        tile.mesh.visible = true
      }
    for (const [key, tile] of this.tiles) {
      if (this.tiles.size <= 16) break
      if (!tile.used) {
        const m = tile.mesh
        this.scene.remove(m)
        m.material.map.dispose()
        m.material.dispose()
        m.geometry.dispose()
        this.tiles.delete(key)
      }
    }
    this.walls.length = 0
    this.cutaways.length = 0
    for (const obj of this.entries) {
      const visible = stop
        ? obj.onTour
        : obj.right > u - w - 2 &&
          obj.left < u + w + 2 &&
          obj.bottom > v - h - 3 &&
          obj.top < v + h + obj.h + 3
      if (!visible) {
        if (obj.mesh) obj.mesh.visible = false
        continue
      }
      if (!obj.mesh) {
        obj.mesh = obj.make()
        this.scene.add(obj.mesh)
      }
      obj.mesh.visible = true
      if (stop || obj.decor) {
        obj.mesh.scale.y = 1
        continue
      }
      if (obj.parts) {
        for (const part of obj.parts) {
          part.mesh = obj.mesh
          this.walls.push(part)
        }
      } else this.walls.push(obj)
      this.cutaways.push(obj)
      obj.mesh.scale.y = roofScale(obj, u - pan, v)
    }
    camera.position.set(this.x + sa * ce * 100, y + se * 100, this.z + ca * ce * 100)
    camera.lookAt(this.x, y, this.z)
    camera.updateMatrixWorld()
    this.view = camera
  }
}
