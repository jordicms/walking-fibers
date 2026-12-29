// Title: the dome and the bell tower at eye level, and the horde coming up from the square.
const town = { x: -932, z: -222, a: 1.25, u: 70, v: 70, open: 14 }
const ca = Math.cos(town.a),
  sa = Math.sin(town.a)
const at = (u, v) => ({ x: town.x + ca * u + sa * v, z: town.z - sa * u + ca * v })
const stop = { ...town, id: 'title', tilt: 0.19, front: 0, box: town }
const heading = (u, v) => Math.atan2(ca * v - sa * u, ca * u + sa * v)
export function vista(world, t, hero) {
  const { rig, w, h } = world
  const wide = w / h > 1
  stop.a = town.a + Math.sin(t * 0.1) * 0.025
  Object.assign(stop, wide ? at(0, 0) : at(11, 0))
  stop.width = wide ? 74 : 45
  stop.portrait = stop.width
  stop.height = wide ? 42 : 96
  stop.y = wide ? 14 : -7
  world.draw(stop, stop)
  world.ctx.clearRect(0, 0, w, h)
  rig.begin()
  const put = (kind, u, v, size, turn, pose) => {
    const p = at(wide ? u : (u - 16) * 0.72 + 11, v)
    rig.person(kind, p.x, p.z, turn, size, { t, lean: 0.03, id: kind + u, ...pose })
  }
  const kinds = ['fiber', 'corb', 'roto', 'fiber', 'tren', 'robe', 'fiber', 'roto', 'corb', 'fiber', 'tren']
  kinds.forEach((kind, i) => {
    const u = -13 + i * 4.9 + (i % 2) * 1.4,
      v = 17 + (i % 3) * 4.6
    put(kind, u, v, 3 + (i % 2) * 0.35, heading((14 - u) * 0.03, 1), { t: t * 0.6 + i, walk: 0.7 })
  })
  const row = wide ? 37 : 34
  put(hero === 'fede' ? 'tu' : 'fede', 10.5, row, 5.5, heading(0.32, 1), { t: t + 1, id: 'pal' })
  put(hero, 21.5, row + 2, 5.9, heading(-0.1, 1), { aim: true, id: 'lead' })
  if (wide) put('boss', 32, row - 4, 5.2, heading(-0.6, 1), { t: t * 0.7, walk: 0.5 })
  const b = at(wide ? 4.5 : 1.4, row + 3)
  rig.shelf.prop('ball', b.x, 1.8 + Math.abs(Math.sin(t * 3.6)) * 4, b.z, { tilt: t * 4, size: 4.2 })
  rig.render(0)
}
