import city from '../data/casco.json' with { type: 'json' }
import { Flow, Guide, center, clear, move, start, walkable } from './navigation.js'

export const duration = 180
export const waves = [
  [0, 'Invasión fiber'],
  [30, 'Llega el Rototom'],
  [60, 'Cierra El Corb'],
  [95, 'El último tren'],
  [135, 'El Revisor'],
]
export const upgrades = {
  watt: ['A todo volumen', 'bolt', 'El megáfono hace un 40 % más de daño base.'],
  tempo: ['Doble bombo', 'fast', 'Lanzas ondas un 25 % más rápido.'],
  disco: ['Vinilo letal', 'disc', 'Un disco más gira a tu alrededor y corta a los zombis.'],
  sub: ['Subidón', 'pulse', 'Una descarga a tu alrededor cada 4 s. Repetir aumenta su fuerza.'],
  shoes: ['Zapatillas', 'shoe', 'Corres un 15 % más rápido y recargas antes el impulso.'],
  magnet: ['Pulsera VIP', 'magnet', 'Atraes pulseras desde 3 m más lejos.'],
  fan: ['Megacono', 'horn', 'Tus ondas cubren 24° y 2 m más.'],
  health: ['Horchata', 'heart', 'Recuperas 40 de vida y ganas 15 de vida máxima.'],
}
const caps = { tempo: 5, disco: 5, shoes: 3, magnet: 3, fan: 4 }
export const enemies = {
  fiber: { hp: 10, speed: 2.55, damage: 10, size: 1, xp: 1 },
  roto: { hp: 28, speed: 1.75, damage: 14, size: 1.14, xp: 2 },
  corb: { hp: 26, speed: 1.98, damage: 14, size: 1.14, xp: 2 },
  tren: { hp: 33, speed: 2.75, damage: 16, size: 1.17, xp: 2 },
  robe: { hp: 800, speed: 2.85, damage: 12, size: 1.33, xp: 7 },
  boss: { hp: 400, speed: 2.9, damage: 22, size: 1.72, xp: 15 },
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const at = (p, angle, r) => ({ x: p.x + Math.cos(angle) * r, z: p.z + Math.sin(angle) * r })
export const stamp = (kills) => Math.min(5, Math.floor(kills / 50))
export const clock = (t) =>
  [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':')

export class Game {
  duration = duration
  waves = waves
  upgrades = upgrades
  maxMobs = 92
  dashTime = 3
  flow = new Flow()
  state = 'playing'
  t = 0
  kills = 0
  level = 1
  xp = 0
  need = 5
  wave = 0
  nextSpawn = 1
  nextFlow = 0
  nextHit = 0
  nextPulse = 0
  nextDash = 0
  dashEnd = 0
  dashCD = 3
  hurtEnd = 0
  flashEnd = 0
  ranks = Object.fromEntries(Object.keys(upgrades).map((k) => [k, 0]))
  choices = []
  mobs = []
  drops = []
  missiles = []
  fx = []
  // Where the hands point: { dir, reach, hold }. Without it the game aims for you.
  aim = null
  pace = 1
  harm = 1
  tough = 1
  discs = []
  sites = city.sites.map((s) => ({ ...s, used: false }))
  constructor(total = 0, random = Math.random, origin = start) {
    this.random = random
    this.maxHealth = 100 + 5 * stamp(total)
    this.hero = { ...origin, kind: 'hero', hp: this.maxHealth, dir: 0, moving: false }
    this.flow.update(this.hero)
    this.notice('Sobrevive 3 minutos', 3)
    for (let i = 0; i < 8; i++) this.spawn('fiber')
  }
  route = []
  guideTo(site) {
    this.guide = this.guide?.target === site ? null : new Guide(site)
    this.route = this.guide?.path(this.hero) ?? []
    this.notice(this.guide ? 'Destino · ' + site.name : 'Ruta cancelada', 1.8)
  }
  notice(text, seconds = 2.3) {
    this.message = text
    this.messageEnd = this.t + seconds
  }
  effect(type, p, life, details = {}) {
    this.fx.push({ type, x: p.x, z: p.z, at: this.t, life, ...details })
  }
  spawn(kind, position) {
    const choices = this.flow.spawns
    if (!position && !choices.length) return
    const base = enemies[kind]
    let p = position
    if (!p)
      for (let i = 0; i < 8; i++) {
        p = center(choices[Math.floor(this.random() * choices.length)])
        if (this.mobs.every((m) => distance(p, m) > 1.65)) break
      }
    const hp = base.hp * this.tough * (1 + 0.18 * this.wave)
    this.mobs.push({
      ...p,
      kind,
      hp,
      max: hp,
      speed: base.speed * this.pace * (0.9 + 0.18 * this.random() + this.t * 0.0018),
      dir: 0,
      offset: this.random() * 6,
      flash: 0,
      next: 0,
      hitDisc: 0,
    })
  }
  hurt(damage) {
    if (this.t < this.hurtEnd || this.t < this.dashEnd) return
    const p = this.hero
    damage = Math.round(damage * this.harm)
    p.hp = Math.max(0, p.hp - damage)
    this.hurtEnd = this.t + 0.84
    this.flashEnd = this.t + 0.28
    this.effect('damage', p, 0.5, { text: '−' + damage })
    if (p.hp === 0) this.state = 'lost'
  }
  hit(m, damage, push) {
    if (m.hp <= 0) return
    m.hp -= damage
    m.flash = this.t + 0.12
    const d = Math.max(0.1, distance(m, this.hero))
    const f = (push / d) * (m.kind === 'boss' || m.kind === 'robe' ? 0.15 : 1)
    move(m, (m.x - this.hero.x) * f, (m.z - this.hero.z) * f)
    if (m.hp > 0) {
      this.effect('hit', m, 0.24)
      return
    }
    this.kills++
    this.effect('pop', m, 0.38, { big: this.kills % 6 === 1 || m.kind === 'boss' || m.kind === 'robe' })
    this.drops.push({ x: m.x, z: m.z, xp: enemies[m.kind].xp, at: this.t })
    if (m.kind === 'boss') this.notice('¡El Revisor ha caído!')
  }
  choose(index) {
    const id = this.choices[index]
    if (this.state !== 'upgrade' || !id) return
    this.ranks[id]++
    if (id === 'health') {
      this.maxHealth += 15
      this.hero.hp = Math.min(this.maxHealth, this.hero.hp + 40)
    }
    this.choices = []
    this.state = 'playing'
    this.hurtEnd = this.t + 0.6
    this.notice(this.upgrades[id][0] + ' · Nv. ' + this.ranks[id], 1.4)
  }
  loot(dt) {
    const p = this.hero
    if (this.guide?.target.landmark && distance(this.guide.target, p) < 2.2) {
      this.notice(this.guide.target.name)
      this.guide = null
      this.route = []
    }
    for (const s of this.sites) {
      if (!s.used && distance(s, p) < (s.radius ?? 2.2) && clear(p, s)) {
        s.used = true
        if (this.guide?.target === s) {
          this.guide = null
          this.route = []
        }
        const before = p.hp
        p.hp = Math.min(this.maxHealth, p.hp + 35)
        this.xp += this.need
        this.effect('heal', p, 1.8, { text: s.name + (p.hp > before ? '  +' + (p.hp - before) + ' ♥' : '') })
      }
    }
    this.drops = this.drops.filter((drop) => {
      const r = distance(p, drop)
      if (r < 0.85) {
        this.xp += drop.xp
        if (this.xp % 8 === 0) p.hp = Math.min(this.maxHealth, p.hp + 2)
        return false
      }
      if (r < 4.2 + this.ranks.magnet * 3 && clear(drop, p)) {
        const k = Math.min(1, (dt * 15) / r)
        drop.x += (p.x - drop.x) * k
        drop.z += (p.z - drop.z) * k
      }
      return this.t - drop.at < 55
    })
    if (this.xp >= this.need) {
      this.level++
      this.xp -= this.need
      this.need += 3
      this.state = 'upgrade'
      const available = Object.keys(upgrades).filter((k) => this.ranks[k] < (caps[k] ?? Infinity))
      if (this.hero.look && available.includes('fan'))
        this.choices.push(available.splice(available.indexOf('fan'), 1)[0])
      while (this.choices.length < 3)
        this.choices.push(available.splice(Math.floor(this.random() * available.length), 1)[0])
    }
  }
  primary() {
    const p = this.hero,
      r = this.ranks
    if (this.t >= this.nextHit) {
      const reach = 9 + 2 * r.fan
      let nearest = null,
        dist = reach
      for (const m of this.mobs) {
        const d = distance(p, m)
        if (m.hp > 0 && d <= dist && clear(p, m)) {
          nearest = m
          dist = d
        }
      }
      if (this.aim ? this.aim.hold : nearest) {
        const a = (p.dir = this.aim?.dir ?? Math.atan2(nearest.z - p.z, nearest.x - p.x))
        const arc = ((32 + r.fan * 12) * Math.PI) / 180
        this.nextHit = this.t + 0.69 / 1.25 ** r.tempo
        this.effect('cone', p, 0.24, { a, arc, reach })
        for (const m of this.mobs) {
          const angle = Math.atan2(m.z - p.z, m.x - p.x)
          if (distance(m, p) <= reach && Math.cos(a - angle) >= Math.cos(arc) && clear(p, m))
            this.hit(m, 12 * (1 + 0.4 * r.watt), 0.58)
        }
      }
    }
  }
  attack(dt) {
    this.primary(dt)
    const p = this.hero,
      r = this.ranks
    if (r.sub && this.t >= this.nextPulse) {
      this.effect('pulse', p, 0.44, { r: 6 })
      for (const m of this.mobs) if (distance(p, m) < 6 && clear(p, m)) this.hit(m, 24 * r.sub, 1.3)
      this.nextPulse = this.t + 4
    }
    this.discs = []
    for (let i = 0; i < r.disco; i++) {
      const disc = at(p, this.t * 3.5 + (i * 2 * Math.PI) / r.disco, 2.95)
      if (!clear(p, disc)) continue
      this.discs.push(disc)
      for (const m of this.mobs)
        if (m.hitDisc <= this.t && distance(disc, m) < 1.32 && clear(p, m)) {
          this.hit(m, 18, 0.5)
          m.hitDisc = this.t + 0.25
        }
    }
  }
  pursue(dt) {
    const p = this.hero
    for (const m of this.mobs) {
      if (m.hp <= 0) continue
      const def = enemies[m.kind],
        d = distance(p, m)
      const target = this.flow.toward(m, p)
      if (!target || d > 36) {
        if (m.kind === 'boss' || m.kind === 'robe') {
          // Neither required fight can be skipped by leaving the local flow field.
          if (this.flow.spawns.length)
            Object.assign(m, center(this.flow.spawns[0]), { warning: null, rushEnd: 0 })
        } else m.hp = 0
        continue
      }
      const aim = Math.atan2(target.z - m.z, target.x - m.x)
      if (!m.warning && !(m.rushEnd > this.t)) m.dir = aim
      const solo = m.kind === 'robe'
      if (
        m.kind !== 'fiber' &&
        target === p &&
        m.next < this.t &&
        d < (solo ? 4.6 : m.kind === 'roto' ? 3.5 : 9)
      ) {
        const windup = solo ? 1.12 : 0.78
        m.warning = { end: this.t + windup, windup, aim, radius: solo ? 4.8 : m.kind === 'roto' ? 3.8 : 0 }
        m.next = this.t + (solo ? 3.15 : 3.5)
      }
      if (m.warning && m.warning.end <= this.t) {
        const a = m.warning.aim
        if (m.kind === 'corb') {
          this.missiles.push({ x: m.x, z: m.z, a, end: this.t + 1.6 })
        } else if (m.warning.radius) {
          const r = m.warning.radius
          this.effect('bass', m, 0.36, { r })
          if (d < r && clear(m, p)) this.hurt(solo ? 16 : def.damage)
        } else m.rushEnd = this.t + 0.7
        m.warning = null
      }
      const rush = m.rushEnd > this.t
      const v = m.warning ? 0 : rush ? 14 : d < 1 ? 0 : m.speed
      let x = Math.cos(m.dir) * v,
        z = Math.sin(m.dir) * v
      if (!rush && !m.warning) {
        for (const b of this.mobs) {
          if (b === m || Math.abs(b.x - m.x) > 1.4 || Math.abs(b.z - m.z) > 1.4) continue
          const gap = distance(m, b)
          if (gap > 0 && gap < 1.38) {
            const f = ((1.38 - gap) * 3.1) / gap
            x += f * (m.x - b.x)
            z += f * (m.z - b.z)
          }
        }
      }
      move(m, dt * x, dt * z)
      if (distance(m, p) < 0.65 + 0.54 * def.size && clear(m, p)) this.hurt(def.damage)
    }
    this.mobs = this.mobs.filter((m) => m.hp > 0)
    this.missiles = this.missiles.filter((b) => {
      const dest = at(b, b.a, dt * 9.5)
      if (!walkable(dest.x, dest.z) || this.t >= b.end) return false
      Object.assign(b, dest)
      if (distance(b, p) < 0.94) {
        this.hurt(12)
        return false
      }
      return true
    })
  }
  // New zombies per second.
  get rhythm() {
    return 1.32 + this.t * 0.017
  }
  // How much the weapon weighs on your legs.
  get stride() {
    return 1
  }
  step(dt, dx = 0, dz = 0, dash = false, aim = null) {
    if (this.state !== 'playing') return
    this.aim = aim
    this.t = Math.min(this.duration, this.t + dt)
    if (this.t >= this.duration) {
      this.state = this.hero.look ? 'lost' : 'won'
      return
    }
    const p = this.hero
    this.fx = this.fx.filter((f) => this.t - f.at < f.life)
    p.moving = dx !== 0 || dz !== 0
    if (p.moving) this.walk = Math.atan2(dz, dx)
    if (aim) p.dir = aim.dir
    else if (p.moving && (p.look || this.nextHit - this.t < 0.46)) p.dir = Math.atan2(dz, dx)
    if (dash && this.nextDash <= this.t) {
      this.dashAngle = p.moving ? this.walk : p.dir
      this.dashEnd = this.t + 0.22
      this.dashCD = this.dashTime - 0.45 * this.ranks.shoes
      this.nextDash = this.t + this.dashCD
    }
    if (this.t < this.dashEnd) {
      this.effect('trail', p, 0.22)
      move(p, dt * 23 * Math.cos(this.dashAngle), dt * 23 * Math.sin(this.dashAngle))
    } else {
      const k = (dt * 5.45 * this.stride * (1 + 0.15 * this.ranks.shoes)) / Math.max(1, Math.hypot(dx, dz))
      move(p, k * dx, k * dz)
    }
    if (this.t >= this.nextFlow) {
      this.flow.update(p)
      if (this.guide) this.route = this.guide.path(p)
      this.nextFlow = this.t + 0.23
    }
    if (this.waves[this.wave + 1]?.[0] <= this.t) {
      this.wave++
      this.notice(this.waves[this.wave][1])
      this.spawn(['fiber', 'roto', 'corb', 'tren', 'boss'][this.wave])
    }
    if (this.t >= this.nextSpawn && this.mobs.length < this.maxMobs) {
      const roll = this.random()
      const kind =
        roll < 0.15 && this.wave >= 3
          ? 'tren'
          : roll < 0.29 && this.wave >= 2
            ? 'corb'
            : roll < 0.46 && this.wave >= 1
              ? 'roto'
              : 'fiber'
      this.spawn(kind)
      this.nextSpawn = this.t + 1 / this.rhythm
    }
    this.attack(dt)
    this.pursue(dt)
    if (this.state === 'playing') this.loot(dt)
  }
}
