import { Game, distance, upgrades } from './game.js'
import { Guide, clear } from './navigation.js'
import { crew } from './crew.js'
import { campanar, corb, rescue, amps } from './locations.js'

const angle = (a, b) => Math.atan2(b.z - a.z, b.x - a.x)
const advance = (p, a, d) => ({ x: p.x + d * Math.cos(a), z: p.z + d * Math.sin(a) })
const accessible = (a, b, r) => distance(a, b) <= r && clear(a, b)
function closest(from, targets, range, ignore) {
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

export class Chapter extends Game {
  duration = 150
  waves = [
    [0, 'La estampida'],
    [12, 'Llega el Rototom'],
    [24, 'Salen de El Corb'],
    [53, 'El último tren'],
  ]
  maxMobs = 42
  phase = 'street'
  shots = []
  speakers = amps.map((p) => ({ ...p, kind: 'amp', hp: 225, max: 225 }))
  warnings = []
  sites = [
    { x: -896, z: -221.25, name: 'Primera ronda', radius: 3.1 },
    { x: -864.5, z: -194.5, name: '¡Otra ronda!', radius: 3.5 },
  ]
  constructor(look = 'tu', total = 0, random = Math.random) {
    super(total, random, campanar)
    this.hero.look = look
    this.hero.dir = 1
    this.friend = look === 'fede' ? 'tu' : 'fede'
    this.weapon = crew[look]
    if (look === 'david') this.dashTime = 2.2
    this.upgrades = {
      ...upgrades,
      fan: [this.weapon.weapon, this.weapon.icon, this.weapon.boost + ' +15 % de daño.'],
      watt: ['Potencia extra', 'bolt', 'Tu arma inicial gana un 40 % de daño base.'],
      tempo: ['A contrarreloj', 'fast', 'Tu arma ataca un 25 % más rápido.'],
    }
    this.track(corb)
    this.notice('¡Han llegado los fibers!', 2.1)
  }
  get goal() {
    if (this.phase === 'street') return 'Llega a El Corb'
    if (this.phase === 'concert')
      return 'Rompe los altavoces · ' + this.speakers.filter((m) => m.hp <= 0).length + '/2'
    return this.friend === 'fede' ? 'Rescata a Fede' : 'Rescata a tu colega'
  }
  get remaining() {
    let d = 0
    for (let i = 1; i < this.route.length; i++) d += distance(this.route[i - 1], this.route[i])
    return Math.ceil(d)
  }
  track(target) {
    if (this.guide) this.guide.retarget(target)
    else this.guide = new Guide(target)
    this.route = this.guide.path(this.hero)
  }
  beginConcert() {
    if (this.state !== 'scene') return
    this.phase = 'concert'
    this.state = 'playing'
    this.hurtEnd = this.t + 2
    this.hero.hp = Math.min(this.maxHealth, this.hero.hp + 35)
    this.warnings = []
    this.spawn('corb', { x: -857.75, z: -166.75 })
    this.spawn('fiber', { x: -849.75, z: -165 })
    this.spawn('fiber', { x: -848.75, z: -178.75 })
    this.nextSound = this.t + 1.6
    this.track(this.speakers[0])
    this.notice('¡Sal del círculo rojo!', 2)
  }
  step(dt, dx, dz, dash) {
    super.step(dt, dx, dz, dash)
    if (this.state !== 'playing') return
    const p = this.hero
    if (this.phase === 'street' && accessible(p, corb, 3.8)) {
      this.state = 'scene'
      this.shots = []
      this.missiles = []
      this.fx = []
    } else if (this.phase === 'concert') {
      const active = this.speakers.filter((s) => s.hp > 0)
      if (!active.length) {
        this.warnings = []
        this.phase = 'rescue'
        this.track(rescue)
        this.notice('¡Se acabó el bis!')
        return
      }
      if (this.guide.target.hp <= 0) this.track(active[0])
      if (this.t >= this.nextSound) {
        this.warnings.push({ x: p.x, z: p.z, r: 3.6, end: this.t + 1.35 })
        this.nextSound = this.t + (active.length === 2 ? 3.2 : 2.6)
      }
      this.warnings = this.warnings.filter((w) => {
        if (w.end > this.t) return true
        this.effect('bass', w, 0.38, { r: w.r })
        if (accessible(w, p, w.r)) this.hurt(18)
        return false
      })
    } else if (this.phase === 'rescue' && accessible(p, rescue, 2.1)) {
      this.state = 'won'
    }
  }
  hit(target, damage, push) {
    if (target.kind !== 'amp') return super.hit(target, damage, push)
    if (target.hp <= 0) return
    target.hp = Math.max(0, target.hp - damage)
    target.flash = this.t + 0.12
    this.effect(target.hp ? 'hit' : 'pop', target, 0.32, { big: !target.hp })
  }
  blast(center, range, amount, targets) {
    this.effect('pulse', center, 0.32, { r: range })
    for (const a of targets) if (a.hp > 0 && accessible(center, a, range)) this.hit(a, amount, 0.85)
  }
  primary(dt) {
    const targets = this.phase === 'concert' ? this.mobs.concat(this.speakers) : this.mobs
    if (this.t >= this.nextHit) this.fire(targets)
    if (!this.shots.length) return
    this.shots = this.shots.filter((b) => this.fly(b, dt, targets))
  }
  fire(targets) {
    const p = this.hero,
      id = p.look,
      rank = this.ranks.fan
    const damage = this.weapon.damage * (1 + 0.4 * this.ranks.watt) * (1 + rank * 0.15)
    let target = closest(p, targets, 11)
    const forward = ['david', 'rafa', 'javier', 'migue'].includes(id)
    if (!target && !forward) return
    if (!forward) p.dir = angle(p, target)
    this.nextHit = this.t + this.weapon.period / 1.25 ** this.ranks.tempo
    this.effect('shot', p, 0.1)
    if (id === 'rafa') {
      const arc = 0.98 + rank * 0.14
      for (const a of rank ? [p.dir, p.dir + Math.PI] : [p.dir]) {
        this.effect('cone', p, 0.27, { a, arc, reach: 7 })
        for (const m of targets)
          if (accessible(p, m, 7) && Math.cos(angle(p, m) - a) >= Math.cos(arc)) this.hit(m, damage, 1.3)
      }
      return
    }
    if (id === 'carlos') {
      const seen = new Set()
      let prev = p
      for (let j = 0; j < 3 + rank * 2 && target; j++) {
        this.effect('spark', prev, 0.24, { tx: target.x, tz: target.z })
        seen.add(target)
        this.hit(target, damage, 0.25)
        prev = target
        target = closest(prev, targets, 4 + rank, seen)
      }
      return
    }
    if (id === 'migue') {
      for (const offset of rank ? [-1.3, 1.3] : [-1.3]) {
        const spot = advance(p, p.dir, offset)
        this.shots.push({
          ...(clear(p, spot) ? spot : { x: p.x, z: p.z }),
          id,
          damage,
          at: this.t,
          end: this.t + 5,
          r: 3.3 + rank * 0.55,
        })
      }
      return
    }
    if (id === 'pepe') {
      let far = target
      for (const m of targets)
        if (m.hp > 0 && distance(m, p) > distance(far, p) && accessible(p, m, 11)) far = m
      for (const m of rank ? [far, target] : [far])
        this.shots.push({
          x: p.x,
          z: p.z,
          id,
          damage,
          from: { x: p.x, z: p.z },
          to: { x: m.x, z: m.z },
          at: this.t,
          end: this.t + 0.48,
          r: 3.7 + rank * 0.45,
        })
      return
    }
    const count = ['tu', 'nico', 'javier'].includes(id) ? 1 + rank : 1
    for (let i = 0; i < count; i++) {
      const a = p.dir + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.27
      this.shots.push({
        id,
        x: p.x,
        z: p.z,
        a,
        damage,
        rank,
        at: this.t,
        end: this.t + (id === 'fede' ? 2.4 : 1.28),
        target: id === 'fede' || id === 'tu' ? target : null,
        seen: new Set(),
      })
    }
  }
  fly(b, dt, targets) {
    const { id, rank, damage } = b
    if (id === 'pepe') {
      const f = Math.min(1, (this.t - b.at) / 0.48)
      b.x = b.from.x + (b.to.x - b.from.x) * f
      b.z = b.from.z + (b.to.z - b.from.z) * f
      b.height = 1 + Math.sin(f * Math.PI) * 3.2
      if (f < 1) return true
      this.blast(b, b.r, damage, targets)
      return false
    }
    if (this.t > b.end) return false
    if (id === 'migue') {
      if (!closest(b, targets, 1.9)) return true
      this.blast(b, b.r, damage, targets)
      return false
    }
    const pizza = id === 'javier',
      ball = id === 'fede'
    const speed = pizza ? 19 : ball ? 21 : 25
    if (b.target?.hp > 0 && clear(b, b.target)) {
      const a = angle(b, b.target)
      const delta = Math.atan2(Math.sin(a - b.a), Math.cos(a - b.a))
      b.a += Math.max(-10 * dt, Math.min(10 * dt, delta))
    }
    if (pizza && b.back) {
      if (distance(b, this.hero) < 0.6) return false
      b.a = angle(b, this.hero)
    }
    const dest = advance(b, b.a, speed * dt)
    if (pizza && !b.back && (this.t - b.at > 0.5 || !clear(b, dest))) {
      b.back = true
      b.seen.clear()
      return true
    }
    if (!clear(b, dest)) return false
    Object.assign(b, dest)
    const m = closest(b, targets, pizza ? 1.26 : 0.92, b.seen)
    if (!m) return true
    b.seen.add(m)
    this.hit(m, damage, id === 'nico' ? -1.25 : 0.32)
    b.target = null
    if (id === 'david') {
      if (rank) this.blast(b, 1.65 + 0.8 * rank, damage * 0.5, targets)
      return false
    }
    if (ball) {
      if (b.seen.size >= 3 + 2 * rank) return false
      b.target = closest(b, targets, 6 + rank, b.seen)
      if (!b.target) return false
      b.a = angle(b, b.target)
    }
    return id !== 'tu' || b.seen.size < 2 + rank
  }
}
