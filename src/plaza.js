import { onPlaza, seatGap, cafeTables } from './locations.js'

// Choreography in local metres. The seats and the furniture share a coordinate system.
const runTime = 1.88
const friends = ['pepe', 'migue', 'carlos', 'tu', 'fede', 'david', 'rafa']
const family = ['Teresa', 'La mujer de Migue', 'red', 'green', 'white', 'violet', 'peach']
const departure = {
  pepe: 9,
  migue: 6,
  carlos: 7,
  tu: 8,
  fede: 10,
  david: 5,
  rafa: 6,
  javier: 8,
  Teresa: 7,
  'La mujer de Migue': 6,
}
// The south side of the square narrows between two blocks.
const aisle = (u, v) => Math.min(10.24 - 0.56 * v, Math.max(u, Math.min(-7.3, 0.77 * v - 22.8)))
const clamp = (x) => Math.max(0, Math.min(x, 1))
export const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

function guests(look) {
  const people = []
  function seat(id, kind, u, v, side, front = false, leave = departure[id] ?? 4, extra = {}) {
    const i = people.length
    people.push({ id, kind, u, v, side, front, leave, delay: (i * 0.27) % 0.73, seed: i * 2.83, ...extra })
  }
  const row = friends.slice()
  const chair = row.indexOf(look)
  if (chair >= 0) row[chair] = 'tu'
  row[3] = look
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) * seatGap
    seat(row[i], row[i], u, 0, u > 0 ? -1 : 1)
    seat(family[i], 'guest' + i, u, 3.2, u > 0 ? -1 : 1, true)
  }
  seat(chair < 0 ? 'tu' : 'javier', chair < 0 ? 'tu' : 'javier', -6.02, 1.66, 1)
  seat('local', 'guest7', 5.88, 1.66, -1, false, 3)
  for (const [index, [u, v]] of cafeTables.entries()) {
    if (!index) continue
    for (let i = 0; i < 4; i++) {
      const target = index === 2 && i === 0
      seat(
        'neighbor' + index + i,
        'guest' + ((index * 4 + i + 3) % 14),
        u + ((i % 2) - 0.5) * seatGap,
        v + (i < 2 ? -1.42 : 1.42),
        i % 2 ? -1 : 1,
        i >= 2,
        target ? 5 : index === 2 ? 3 : 2,
        { target, neighbor: true },
      )
    }
  }
  return people
}

// End positions are on the pavement, clear of the parked car and out of melee reach.
// These are the first four real zombies of the run. They keep their places at handoff.
const approach = [
  [12.4, -1.3, 7.15, -0.68],
  [13.1, 1.4, 8.95, 1.2],
  [11.4, 3.1, 8.4, 3.8],
  [9.6, 4.6, 5.7, 4.6],
]

export class Plaza {
  time = 0
  index = 0
  entered = [0]
  auto = true
  ending = false
  constructor(game, lines) {
    this.game = game
    this.lines = lines
    game.state = 'intro'
    this.people = guests(game.hero.look)
    this.invaders = game.mobs.slice(0, approach.length)
    this.setLine(0)
  }
  get speaker() {
    return this.lines[this.index][0]
  }
  get last() {
    return this.index === this.lines.length - 1
  }
  get canPlay() {
    return this.index >= 10 && this.since(10) >= this.clearTime
  }
  get waiting() {
    // Hold the final reaction until the last runners have made it down the street.
    return this.index === 10 && !this.canPlay
  }
  get progress() {
    return clamp((this.since(this.index) - (this.index === 10 ? this.clearTime : 0)) / this.duration)
  }
  since(line) {
    return line <= this.index ? this.time - this.entered[line] : -1
  }
  setLine(n) {
    this.index = n
    this.entered.length = n + 1
    this.entered[n] = this.time
    if (n === 10) {
      // A quick reader can get here with several groups still crossing the square.
      this.clearTime = Math.max(
        0,
        1.7 + 5 * 0.18 - this.since(2),
        ...this.people
          .filter((a) => a.id !== this.game.hero.look)
          .map((a) => a.delay + runTime - this.since(a.leave)),
      )
    }
    this.focus =
      this.people.find((p) => p.id === this.speaker) ?? this.people.find((p) => p.id === this.game.hero.look)
    this.duration = 1.5 + this.lines[n][1].length / 23
  }
  step(dt) {
    this.time += dt
    if (this.ending) return
    if (this.auto && this.progress >= 1) this.next()
  }
  next() {
    if (this.ending) return
    if (!this.last) this.setLine(this.index + 1)
    else {
      this.ending = true
      this.endAt = this.time
    }
  }
  back() {
    if (this.ending || !this.index) return
    this.setLine(this.index - 1)
  }
  get pullback() {
    if (!this.ending) return 0
    return smooth((this.time - this.endAt) / 1.06)
  }
  get cleared() {
    return this.ending && this.pullback === 1 && this.canPlay
  }
  actors() {
    const actors = []
    const hero = this.game.hero.look
    for (const a of this.people) {
      const player = a.id === hero
      const elapsed = player ? -1 : this.since(a.leave) - a.delay
      if (elapsed >= runTime) continue
      const active = a.id === this.speaker
      const run = Math.max(0, elapsed)
      const direction = a.id === 'fede' ? 1 : a.u > 0 ? 1 : -1
      const jump = smooth(run / 0.25)
      const stride = Math.max(0, run - 0.1)
      // Two escape lanes. Cross the square in front of the tables or follow the street behind them.
      const distance = stride * 6.8 + stride * stride * 0.95
      const south = a.front || a.v > 4
      const along = a.u + direction * distance
      const v = south
        ? a.v + jump * 0.64 + distance
        : a.v - jump * 0.4 - stride * 0.26 + Math.max(0, along - 14) * 0.26
      const u = south ? aisle(a.u + direction * Math.min(distance * 0.2, 1.3), v) : along
      const sitting = run === 0 && (!player || this.index < 10)
      actors.push({
        ...a,
        ...onPlaza(u, v),
        active,
        player,
        sitting,
        running: run > 0,
        side: run > 0 ? direction : a.side,
        alpha: clamp((runTime - run) / 0.42),
        bitten: a.target && this.index === 4,
        scale: player && this.index >= 10 ? 1.19 : active ? 1 : a.neighbor ? 0.74 : a.front ? 0.76 : 0.87,
      })
    }
    for (let i = 0; i < 6; i++) {
      const run = Math.max(0, this.since(2) - i * 0.18)
      if (run >= 1.7) continue
      const angle = this.time * (1.22 + i * 0.035) + i * 1.04
      const dir = i < 3 ? -1 : 1
      const u = dir * (2.15 + (i % 3) * 1.26 + Math.sin(angle) * 1.13 + run * ((i % 3) - 1) * 1.12)
      const v = 5.55 + Math.cos(angle) * 0.64 + run * 7.7
      actors.push({
        ...onPlaza(aisle(u, v), v),
        kind: 'kid' + (i % 4),
        seed: i,
        scale: 0.58,
        side: run ? dir : dir * Math.sign(Math.cos(angle) || 1),
        running: true,
        alpha: clamp((1.7 - run) * 2.5),
        child: true,
      })
    }
    if (this.index >= 2)
      for (const [i, m] of this.invaders.entries()) {
        const [x0, z0, x1, z1] = approach[i]
        const f = this.index >= 4 ? 1 : smooth((this.since(2) - i * 0.37) / 3.3)
        const bite = i === 0 && this.index === 4
        Object.assign(m, onPlaza(x0 + (x1 - x0) * f, z0 + (z1 - z0) * f))
        actors.push({
          ...m,
          seed: m.offset,
          side: -1,
          scale: 1,
          alpha: 1,
          zombie: true,
          running: f < 1,
          bite,
        })
      }
    return actors
  }
  release() {
    for (const [i, m] of this.invaders.entries()) {
      const [, , u, v] = approach[i]
      Object.assign(m, onPlaza(u, v), { dir: Math.PI })
    }
    this.game.state = 'playing'
    this.game.notice(this.game.hero.look === 'fede' ? '¡A por tu colega!' : '¡A por Fede!', 1.7)
  }
}
