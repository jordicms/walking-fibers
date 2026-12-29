// A player that aims late, misses and dodges, to measure how hard the chapter is.
import { Chapter } from '../src/chapter.js'
import { distance } from '../src/game.js'
import { Guide } from '../src/navigation.js'
import { closest, angle } from '../src/weapons.js'
import { seeded } from '../src/paving.js'

// lag: seconds to react. err: how much the aim wanders. near: the distance it keeps, in metres.
export const kinds = {
  torpe: { lag: 0.42, err: 0.24, near: 2.2, dash: 0.35 },
  normal: { lag: 0.25, err: 0.12, near: 3, dash: 0.65 },
  fino: { lag: 0.14, err: 0.05, near: 3.6, dash: 0.92 },
  asistido: { lag: 0.25, err: 0, near: 3, dash: 0.65, auto: true },
}
export function play(id, seed, kind) {
  const k = kinds[kind],
    r = seeded(seed * 31 + 7),
    g = new Chapter(id, 0, seeded(seed))
  g.random = seeded(seed * 7 + 1)
  let next = 0,
    mv = [0, 0],
    aim = { dir: 0, reach: 6, hold: false },
    dash = false,
    guide = null,
    stages = {},
    spin = r() < 0.5 ? 1 : -1,
    hold = 0
  for (let i = 0; i < 60 * 600; i++) {
    if (g.state === 'scene') g.beginConcert()
    if (g.state === 'upgrade') {
      const pr = {
        fan: 5,
        watt: 4.5,
        tempo: 4,
        disco: 4.2,
        sub: 3.5,
        shoes: 2,
        magnet: 1.5,
        health: g.hero.hp < 55 ? 9 : 1,
      }
      let b = 0
      g.choices.forEach((c, j) => {
        if (
          pr[c] - g.ranks[c] * 0.7 + r() * (kind === 'torpe' ? 4 : 1) >
          pr[g.choices[b]] - g.ranks[g.choices[b]] * 0.7
        )
          b = j
      })
      g.choose(b)
    }
    if (g.state !== 'playing') break
    stages[g.phase] ??= Math.round(g.t)
    const p = g.hero
    if (g.t >= next) {
      next = g.t + k.lag
      dash = false
      // move: away from the close ones, around the pack, toward the goal or the stars when hurt
      let x = 0,
        z = 0,
        n = 0
      for (const m of g.mobs) {
        const d = distance(m, p)
        if (d < k.near + 2.5 && m.hp > 0) {
          const f = (k.near + 2.5 - d) / d
          x += (p.x - m.x) * f
          z += (p.z - m.z) * f
          if (d < k.near) n++
        }
        if (m.warning && d < 9) {
          const a = m.warning.aim
          x += -Math.sin(a) * 3 * spin
          z += Math.cos(a) * 3 * spin
        }
      }
      for (const b of g.missiles) {
        const d = distance(b, p)
        if (d < 5) {
          x += -Math.sin(b.a) * 3 * spin
          z += Math.cos(b.a) * 3 * spin
        }
      }
      for (const w of g.warnings) {
        const d = distance(w, p)
        if (d < w.r + 0.6) {
          x += ((p.x - w.x + 0.1) * 4) / (d + 0.3)
          z += ((p.z - w.z + 0.1) * 4) / (d + 0.3)
        }
      }
      const site = g.sites.find((s) => !s.used)
      let goal =
        g.phase === 'street' && g.tally < g.quota
          ? (site ?? g.guide?.target)
          : g.phase === 'terrace'
            ? { x: -908, z: -233 }
            : g.phase === 'boss' || !g.guide
              ? { x: -856, z: -170 }
              : g.guide?.target
      if (g.phase === 'street' && !site && g.tally < g.quota) goal = { x: -880, z: -206 }
      const ball = id === 'fede' && g.shots.find((b) => b.loose)
      const drop = g.drops.reduce(
        (a, d) => (distance(d, p) < distance(a ?? { x: 1e9, z: 0 }, p) ? d : a),
        null,
      )
      if (ball && r() < 0.9) goal = ball
      else if (
        n < 3 &&
        drop &&
        distance(drop, p) < ((g.quota && g.tally < g.quota) || g.phase === 'boss' ? 9 : 2.5) &&
        g.phase !== 'rescue'
      )
        goal = drop
      if (goal) {
        guide ??= new Guide(goal)
        if (guide.target !== goal) guide.retarget(goal)
        const q = guide.path(p)[1] ?? goal
        const d = Math.max(0.3, distance(q, p)),
          want = distance(goal, p) > 2 || ball || drop === goal || g.phase === 'rescue' ? 1.7 : 0.3
        const f =
          g.phase === 'rescue' ||
          (g.phase === 'street' && g.tally >= g.quota) ||
          (g.phase === 'concert' && g.tally >= g.quota)
            ? 7
            : want
        x += ((q.x - p.x) / d) * f
        z += ((q.z - p.z) / d) * f
      }
      if (n >= 1) {
        const t = x
        x -= z * 0.45 * spin
        z += t * 0.45 * spin
      }
      const l = Math.hypot(x, z) || 1
      mv = [x / l, z / l]
      if (
        (n >= 3 ||
          (n >= 1 && p.hp < 40) ||
          g.warnings.some((w) => distance(w, p) < w.r && w.end - g.t < 0.6)) &&
        r() < k.dash
      )
        dash = true
      if (id === 'david' && g.nextDash <= g.t && r() < k.dash) {
        const m = closest(p, g.targets, 5)
        if (m) {
          const a = angle(p, m) + (r() - 0.5) * k.err * 2
          mv = [Math.cos(a), Math.sin(a)]
          dash = true
        }
      }
      // aim
      const m = closest(p, g.targets, g.arms.range) ?? null
      if (m) {
        const lead = id === 'pepe' ? 0.62 : distance(m, p) / 25,
          a = m.kind === 'amp' ? 0 : m.speed * lead
        const q = { x: m.x + Math.cos(m.dir) * a, z: m.z + Math.sin(m.dir) * a }
        aim = {
          dir: angle(p, q) + (r() + r() - 1) * k.err * 1.6,
          reach: distance(q, p) * (1 + (r() - 0.5) * k.err * 2),
          hold: true,
        }
      } else aim = { ...aim, hold: false }
      if (id === 'tu' && g.heat > (kind === 'torpe' ? 1.1 : 0.8)) hold = 1
      if (hold && g.heat < 0.35) hold = 0
      if (hold) aim.hold = false
      if (id === 'rafa') {
        const full = g.charge >= (kind === 'torpe' ? 0.45 : 0.95)
        aim.hold = !(full || (g.charge > 0.5 && n >= 2))
      }
    }
    g.step(1 / 60, mv[0], mv[1], dash, k.auto ? null : aim)
    dash = false
  }
  return { g, stages }
}
