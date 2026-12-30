import { distance } from './game.js'
import { clear, walkable } from './navigation.js'

export const angle = (a, b) => Math.atan2(b.z - a.z, b.x - a.x)
export const advance = (p, a, d) => ({ x: p.x + d * Math.cos(a), z: p.z + d * Math.sin(a) })
export const accessible = (a, b, r) => distance(a, b) <= r && clear(a, b)
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
export function closest(from, targets, range, ignore) {
  let target
  for (const candidate of targets) {
    if (candidate.hp <= 0 || ignore?.has(candidate)) continue
    if (accessible(from, candidate, range)) {
      target = candidate
      range = distance(from, candidate)
    }
  }
  return target
}

// Every weapon asks for something different from the hands. `use` runs on each step with
// the aim { dir, reach, hold, release, target }. `gauge` is the bar under the health.
const launch = (g, id, a, more = {}) =>
  g.shots.push({
    id,
    x: g.hero.x,
    z: g.hero.z,
    a,
    damage: g.power,
    rank: g.ranks.fan,
    at: g.t,
    end: g.t + 1.28,
    seen: new Set(),
    ...more,
  })
const rate = (g, seconds) => (g.nextHit = g.t + seconds / 1.25 ** g.ranks.tempo)
// Extra shots open around the first one: 0, 1, -1, 2, -2…
const fan = (i, gap) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * gap

export const arms = {
  // Hold for a stream of pixels, let go before the controller burns.
  tu: {
    range: 11,
    gauge: (g) => ({ value: g.heat, hot: g.jammed, text: g.jammed ? 'Quemado' : 'Calor' }),
    use(g, a, dt) {
      if (g.t - g.lastShot > 0.22) g.heat = Math.max(0, g.heat - dt * 0.75)
      if (g.jammed && g.heat === 0) g.jammed = false
      if (a.auto) {
        if (g.heat > 0.86) g.resting = true
        if (g.heat < 0.25) g.resting = false
      }
      if (!a.hold || g.jammed || (a.auto && g.resting) || g.t < g.nextHit) return
      rate(g, 0.15)
      g.lastShot = g.t
      g.heat += 0.056 / 1.25 ** g.ranks.tempo
      const direction = a.dir + (g.random() - 0.5) * 0.2 * g.heat
      const hot = g.heat >= 0.75
      for (let i = 0; i <= g.ranks.fan; i++)
        launch(g, 'tu', direction + fan(i, 0.13), { end: g.t + 0.5, hot })
      if (g.heat >= 1) {
        g.heat = 1
        g.jammed = true
        g.notice('¡Mando quemado!', 1)
      }
      g.effect('shot', g.hero, 0.1, { a: direction, hot })
    },
  },
  // There is a single ball. Kick it, and go and get it.
  fede: {
    range: 12,
    gauge: (g) => ({
      value: g.combo / 5,
      hot: g.shots.length > 0,
      text: g.shots.length ? 'Balón fuera' : g.combo ? 'Racha ×' + g.combo : 'Balón listo',
    }),
    use(g, a) {
      if (!a.hold || g.shots.length || g.t < g.nextHit) return
      rate(g, 0.3)
      launch(g, 'fede', a.dir, {
        end: g.t + 1.5,
        damage: g.power * (1 + 0.2 * g.combo),
        left: 4 + 2 * g.ranks.fan,
      })
      g.effect('shot', g.hero, 0.1)
    },
  },
  // The weapon is the dash. The shot only helps to finish someone off.
  david: {
    range: 10,
    gauge: (g) => {
      const value = 1 - Math.max(0, g.nextDash - g.t) / g.dashCD
      return { value, hot: value === 1, text: value === 1 ? 'Sprint listo' : 'Recargando' }
    },
    use(g, a) {
      if (!a.hold || g.t < g.nextHit) return
      rate(g, 0.4)
      launch(g, 'david', a.dir, { damage: g.power * 0.3 })
      g.effect('shot', g.hero, 0.1)
    },
  },
  // The longer you hold it in, the further it goes.
  rafa: {
    range: 7.5,
    gauge: (g) => ({ value: g.charge, hot: g.charge === 1, text: g.charge === 1 ? '¡Suéltalo!' : 'Carga' }),
    use(g, a, dt) {
      const ready = g.t >= g.nextHit
      if (a.hold && ready) g.charge = Math.min(1, g.charge + (dt / 0.95) * 1.25 ** g.ranks.tempo)
      const go = a.auto ? g.charge === 1 && a.target : !a.hold
      if (!g.charge || !go) return
      const k = g.charge,
        { reach, arc } = shout(g)
      g.charge = 0
      g.nextHit = g.t + 0.2
      for (const dir of g.ranks.fan ? [a.dir, a.dir + Math.PI] : [a.dir]) {
        g.effect('cone', g.hero, 0.27, { a: dir, arc, reach })
        for (const m of g.targets)
          if (accessible(g.hero, m, reach) && Math.cos(angle(g.hero, m) - dir) >= Math.cos(arc))
            g.hit(m, g.power * (0.25 + 0.75 * k), 0.4 + 2.2 * k)
      }
    },
  },
  // One long line. Wait until they queue up.
  nico: {
    range: 14,
    gauge: (g) => ({ value: ready(g, 1), hot: false, text: 'Arpón' }),
    use(g, a) {
      if (!a.hold || g.t < g.nextHit) return
      rate(g, 1)
      for (let i = 0; i <= g.ranks.fan; i++) launch(g, 'nico', a.dir + fan(i, 0.2), { end: g.t + 0.6 })
      g.effect('shot', g.hero, 0.1)
    },
  },
  // Mines at your back. One sets off the next.
  migue: {
    range: 9,
    blind: true,
    gauge: (g) => ({
      value: 1 - g.shots.length / pieces(g),
      hot: g.shots.length >= pieces(g),
      text: g.shots.length + '/' + pieces(g) + ' piezas',
    }),
    use(g, a) {
      if (!a.hold || g.t < g.nextHit || g.shots.length >= pieces(g)) return
      rate(g, 0.36)
      const spot = advance(g.hero, a.walk + Math.PI, 1.1)
      launch(g, 'migue', 0, {
        ...(clear(g.hero, spot) ? spot : { x: g.hero.x, z: g.hero.z }),
        end: g.t + 14,
        r: 3.2 + g.ranks.fan * 0.4,
      })
    },
  },
  // It hurts more on the way back, and it comes back to wherever you are.
  javier: {
    range: 9,
    gauge: (g) => {
      const all = 1 + g.ranks.fan,
        here = all - g.shots.length
      return { value: here / all, hot: !here, text: here ? 'Pizza lista' : 'Volviendo' }
    },
    use(g, a) {
      if (!a.hold || g.t < g.nextHit || g.shots.length > g.ranks.fan) return
      rate(g, 0.24)
      launch(g, 'javier', a.dir, { end: g.t + 4 })
      g.effect('shot', g.hero, 0.1)
    },
  },
  // The only one that aims for you. You have to get close.
  carlos: {
    range: 6.5,
    blind: true,
    always: true,
    gauge: (g) => ({ value: ready(g, 0.62), hot: false, text: 'Saluda solo' }),
    use(g) {
      const p = g.hero
      let target = closest(p, g.targets, 6.5)
      if (!target || g.t < g.nextHit) return
      rate(g, 0.62)
      const seen = new Set()
      let prev = p
      for (let j = 0; j < 3 + g.ranks.fan * 2 && target; j++) {
        g.effect('spark', prev, 0.24, { tx: target.x, tz: target.z })
        seen.add(target)
        g.hit(target, g.power, 0.25)
        prev = target
        target = closest(prev, g.targets, 4 + g.ranks.fan * 0.6, seen)
      }
      g.effect('shot', p, 0.1)
    },
  },
  // It lands where you point, even on the other side of a building.
  pepe: {
    range: 12,
    gauge: (g) => ({ value: ready(g, 0.95), hot: false, text: 'Mortero' }),
    use(g, a) {
      if (!a.hold || g.t < g.nextHit) return
      const p = g.hero
      const spots = [landing(g, a)]
      for (let i = 1; i <= g.ranks.fan; i++) {
        const near = advance(spots[0], a.dir + (i % 2 ? 1 : -1) * 1.57, 2.6 * Math.ceil(i / 2))
        if (walkable(near.x, near.z)) spots.push(near)
      }
      rate(g, 0.95)
      for (const to of spots)
        launch(g, 'pepe', a.dir, { from: { x: p.x, z: p.z }, to, end: g.t + 0.62, r: 3 + g.ranks.fan * 0.25 })
      g.effect('shot', p, 0.1)
    },
  },
}
const ready = (g, seconds) => clamp(1 - ((g.nextHit - g.t) * 1.25 ** g.ranks.tempo) / seconds, 0, 1)
export const pieces = (g) => 6 + g.ranks.fan
export const shout = (g) => ({
  reach: 3.6 + 5.4 * g.charge,
  arc: 0.95 - 0.32 * g.charge + g.ranks.fan * 0.08,
})
// The nearest open street to the point, coming back towards the hero.
export function landing(g, a) {
  for (let r = clamp(a.reach, 2, 12); r > 0; r -= 0.5) {
    const spot = advance(g.hero, a.dir, r)
    if (walkable(spot.x, spot.z)) return spot
  }
  return { x: g.hero.x, z: g.hero.z }
}

function blast(g, center, range, amount) {
  g.effect('pulse', center, 0.32, { r: range })
  for (const m of g.targets) if (m.hp > 0 && accessible(center, m, range)) g.hit(m, amount, 0.85)
}
// One step of something in the air. False takes it away.
export function fly(g, b, dt) {
  const { id, rank, damage } = b,
    p = g.hero
  if (id === 'pepe') {
    const f = Math.min(1, (g.t - b.at) / 0.62)
    b.x = b.from.x + (b.to.x - b.from.x) * f
    b.z = b.from.z + (b.to.z - b.from.z) * f
    b.height = 1 + Math.sin(f * Math.PI) * 4.4
    if (f < 1) return true
    blast(g, b, b.r, damage)
    return false
  }
  if (id === 'migue') {
    if (b.lit) {
      if (g.t < b.lit) return true
      blast(g, b, b.r, damage * b.chain)
      for (const o of g.shots)
        if (o !== b && !o.lit && distance(o, b) < b.r + 0.6) {
          o.lit = g.t + 0.09
          o.chain = Math.min(2, b.chain + 0.2)
        }
      return false
    }
    if (g.t > b.end) return false
    if (g.t - b.at > 0.2 && closest(b, g.targets, 1.5)) {
      b.lit = g.t
      b.chain = 1
    }
    return true
  }
  if (id === 'fede') return roll(g, b, dt)
  if (g.t > b.end) return false
  const pizza = id === 'javier'
  if (pizza && b.back) {
    if (distance(b, p) < 0.8) return false
    b.a = angle(b, p)
  }
  const dest = advance(b, b.a, (pizza ? 19 : 25) * dt)
  // On its way home the pizza flies over the tables, or it would never arrive.
  const blocked = !b.back && !clear(b, dest)
  if (pizza && !b.back && (g.t - b.at > 0.5 || blocked)) {
    b.back = true
    b.seen.clear()
    return true
  }
  if (blocked) {
    g.effect('chips', b, 0.18, { a: b.a })
    return false
  }
  Object.assign(b, dest)
  const m = closest(b, g.targets, pizza ? 1.3 : 0.92, b.seen)
  if (!m) return true
  b.seen.add(m)
  g.hit(m, damage * (b.back ? 1.6 : 1), id === 'nico' ? -1.6 : 0.32)
  if (id === 'tu') return b.seen.size < 1 + Math.ceil(rank / 2)
  return id !== 'david'
}
function roll(g, b, dt) {
  const p = g.hero
  if (g.t - b.at > 0.25 && distance(b, p) < 1.9) {
    g.combo = Math.min(5, g.combo + 1)
    g.nextHit = Math.min(g.nextHit, g.t)
    return false
  }
  if (!b.loose && (b.left <= 0 || g.t > b.end)) {
    b.loose = g.t
    b.a = angle(b, p)
  }
  if (b.loose && g.t - b.loose > 2.4) {
    g.combo = 0
    return false
  }
  const speed = b.loose ? Math.max(0, 12 - 8 * (g.t - b.loose)) : 21
  b.height = b.loose ? 0.45 : 1.05
  if (!b.loose && b.target?.hp > 0) b.a += clamp(turnTo(b.a, angle(b, b.target)), -12 * dt, 12 * dt)
  const dest = advance(b, b.a, speed * dt)
  if (!clear(b, dest)) {
    // Off the wall, like in the schoolyard.
    const flat = clear(b, { x: dest.x, z: b.z })
    b.a = flat ? -b.a : Math.PI - b.a
    b.target = null
    return true
  }
  Object.assign(b, dest)
  if (b.loose) return true
  const m = closest(b, g.targets, 1.05, b.seen)
  if (!m) return true
  b.seen.add(m)
  b.left--
  g.hit(m, b.damage, 1.5)
  b.target = closest(b, g.targets, 6 + b.rank, b.seen)
  if (b.target) b.a = angle(b, b.target)
  else b.left = 0
  return true
}
// David goes through them. If someone falls, he can go again.
export function slice(g) {
  for (const m of g.targets) {
    if (m.hp <= 0 || g.sliced.has(m) || !accessible(g.hero, m, 1.9)) continue
    g.sliced.add(m)
    g.hit(m, g.power, 0.4)
    if (m.hp <= 0) g.nextDash = Math.min(g.nextDash, g.dashEnd)
  }
}
export const burst = (g) => g.ranks.fan && blast(g, g.hero, 2.2 + 0.6 * g.ranks.fan, g.power * 0.6)
