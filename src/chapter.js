import { Game, distance, upgrades, enemies } from './game.js'
import { Guide, start } from './navigation.js'
import { crew } from './crew.js'
import { campanar, corb, rescue, amps, mic, landingZone } from './locations.js'
import { arms, accessible, advance, angle, burst, closest, fly, slice } from './weapons.js'

// Nobody gets past a stage by running. Each one asks for a number of zombies.
export const quotas = { terrace: 40, street: 80, concert: 60 }

export class Chapter extends Game {
  duration = 360
  waves = [
    [0, 'La estampida'],
    [30, 'Llega el Rototom'],
    [65, 'Salen de El Corb'],
    [110, 'El último tren'],
  ]
  maxMobs = 38
  pace = 1.3
  tough = 1.5
  // The terrace is for learning to aim. From the street on, it hurts.
  harm = 0.8
  phase = 'terrace'
  since = 0
  shots = []
  heat = 0
  jammed = false
  lastShot = -9
  charge = 0
  combo = 0
  walk = 0
  sliced = new Set()
  speakers = amps.map((p) => ({ ...p, kind: 'amp', hp: 420, max: 420 }))
  warnings = []
  leap = null
  singer = null
  sites = [
    { x: -896, z: -221.25, name: 'Primera ronda', radius: 3.1 },
    { x: -864.5, z: -194.5, name: '¡Otra ronda!', radius: 3.5 },
  ]
  constructor(look = 'tu', total = 0, random = Math.random, checkpoint = null, origin = campanar) {
    super(total, random, checkpoint ? corb : origin)
    this.hero.dir = 1
    this.friend = look === 'fede' ? 'tu' : 'fede'
    this.arm(look)
    if (checkpoint) this.restore(checkpoint)
    else this.notice('¡Defiende la terraza!', 2.6)
  }
  arm(look) {
    this.hero.look = look
    this.weapon = crew[look]
    this.arms = arms[look]
    this.dashTime = look === 'david' ? 2.4 : 3
    this.shots = []
    this.heat = this.charge = this.combo = 0
    this.jammed = this.resting = false
    this.upgrades = {
      ...upgrades,
      fan: [this.weapon.weapon, this.weapon.icon, this.weapon.boost + ' +15 % de daño.'],
      watt: ['Potencia extra', 'bolt', 'Tu arma inicial gana un 40 % de daño base.'],
      tempo: ['A contrarreloj', 'fast', 'Tu arma va un 25 % más rápida.'],
    }
  }
  get rhythm() {
    if (this.phase === 'boss') return 1
    if (this.leap || this.singer?.hp > 0) return 1.12
    return 1.5 + this.t * 0.006
  }
  get power() {
    return this.weapon.damage * (1 + 0.4 * this.ranks.watt) * (1 + this.ranks.fan * 0.15)
  }
  get gauge() {
    return this.arms.gauge(this)
  }
  get targets() {
    return this.phase === 'concert' ? this.mobs.concat(this.speakers) : this.mobs
  }
  get stride() {
    if (this.charge) return 0.62
    return this.t - this.lastShot < 0.2 ? 0.82 : 1
  }
  // Zombies of this stage, and how many it asks for.
  get quota() {
    return quotas[this.phase] ?? 0
  }
  get tally() {
    return Math.min(this.quota, this.kills - this.since)
  }
  get goal() {
    const count = this.tally + '/' + this.quota
    if (this.phase === 'terrace') return 'Defiende la terraza · ' + count
    if (this.phase === 'street')
      return this.tally < this.quota ? 'Limpia la calle · ' + count : 'Entra en El Corb'
    if (this.phase === 'concert') {
      const down = this.speakers.filter((m) => m.hp <= 0).length
      if (down === 2 && this.tally === this.quota && this.singer?.hp > 0) return 'Derrota a Robe zombi'
      return down < 2 && this.tally < this.quota
        ? 'Altavoces ' + down + '/2 · Pista ' + count
        : down < 2
          ? 'Rompe los altavoces · ' + down + '/2'
          : 'Vacía la pista · ' + count
    }
    if (this.phase === 'boss') return 'Tumba al Revisor'
    return this.friend === 'fede' ? 'Rescata a Fede' : 'Rescata a tu colega'
  }
  get progress() {
    if (this.phase === 'boss') return this.boss ? 1 - Math.max(0, this.boss.hp) / this.boss.max : 1
    if (this.phase === 'concert') {
      const left = this.speakers.reduce((sum, m) => sum + m.hp / m.max, 0)
      const solo = this.singer ? 1 - Math.max(0, this.singer.hp) / this.singer.max : 0
      return (this.tally / this.quota + 2 - left + solo) / 4
    }
    return this.quota ? this.tally / this.quota : 1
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
  enter(phase) {
    this.phase = phase
    this.since = this.kills
    this.harm = 1.3
  }
  // Falling at the concert does not mean walking there again.
  save() {
    const { t, kills, level, xp, need, maxHealth, wave } = this
    this.checkpoint = { t, kills, level, xp, need, maxHealth, wave, ranks: { ...this.ranks } }
  }
  restore(saved) {
    Object.assign(this, saved, { ranks: { ...saved.ranks }, checkpoint: saved })
    this.counted = saved.kills
    this.mobs = []
    for (const s of this.sites) s.used = true
    this.nextSpawn = this.t + 1
    this.hero.hp = this.maxHealth
    this.phase = 'street'
    this.state = 'scene'
    this.track(corb)
  }
  beginConcert() {
    if (this.state !== 'scene') return
    this.enter('concert')
    this.state = 'playing'
    this.save()
    this.duration = Math.max(this.duration, this.t + 150)
    this.hurtEnd = this.t + 2
    this.hero.hp = Math.min(this.maxHealth, this.hero.hp + 50)
    this.warnings = []
    this.spawn('corb', { x: -857.75, z: -166.75 })
    this.spawn('fiber', { x: -849.75, z: -165 })
    this.spawn('fiber', { x: -848.75, z: -178.75 })
    this.nextSound = this.t + 1.6
    this.track(this.speakers[0])
    this.notice('¡Sal del círculo rojo!', 2)
  }
  step(dt, dx, dz, dash, aim) {
    super.step(dt, dx, dz, dash, aim)
    if (this.state !== 'playing') return
    this.advance()
  }
  advance() {
    const p = this.hero
    if (!this.told && this.t > 2.8 && this.phase === 'terrace') {
      this.told = true
      this.notice(this.weapon.verb, 3.4)
    }
    if (this.phase === 'terrace' && this.tally >= this.quota) {
      this.enter('street')
      this.track(corb)
      this.notice('¡Terraza despejada! A El Corb', 2.4)
    } else if (this.phase === 'street') {
      if (this.tally >= this.quota && !this.open) {
        this.open = true
        this.notice('¡El Corb abre la puerta!', 2.4)
      }
      if (!accessible(p, corb, 3.8)) return
      if (!this.open) {
        if (this.t > this.messageEnd)
          this.notice('Cerrado: faltan ' + (this.quota - this.tally) + ' zombis', 0.6)
        return
      }
      this.state = 'scene'
      this.shots = []
      this.missiles = []
      this.fx = []
    } else if (this.phase === 'concert') this.concert()
    else if (this.phase === 'boss') {
      // Halfway through he calls for help, once.
      if (this.boss.hp < this.boss.max / 2 && !this.called) {
        this.called = true
        for (const kind of ['tren', 'roto', 'tren', 'corb', 'fiber', 'fiber']) this.spawn(kind)
        this.notice('¡El Revisor llama a seguridad!', 2)
      }
      if (this.boss.hp > 0) return
      this.phase = 'rescue'
      this.track(rescue)
    } else if (this.phase === 'rescue' && accessible(p, rescue, 2.1)) this.state = 'won'
  }
  // One continuous position from the microphone to the street, driven by game time.
  // While airborne the singer is scenery. Only the landed enemy can be hit or pursue the player.
  get frontman() {
    if (this.singer) return null
    if (!this.leap) return mic
    const f = Math.max(0, Math.min(1, (this.t - this.leap.start) / (this.leap.end - this.leap.start)))
    return {
      x: mic.x + (landingZone.x - mic.x) * f,
      z: mic.z + (landingZone.z - mic.z) * f,
      y: mic.y * (1 - f) + 11.6 * f * (1 - f),
      f,
    }
  }
  leaveStage() {
    if (!this.leap) {
      this.leap = { cue: this.t, start: this.t + 0.55, end: this.t + 1.5 }
      this.warnings = []
      this.nextSound = this.leap.end + 2.25
      this.notice('¡Robe salta a la pista!', 1.55)
    }
    if (this.t < this.leap.end) return
    this.leap = null
    const { x, z, r } = landingZone
    this.spawn('robe', { x, z })
    this.singer = this.mobs.at(-1)
    // Keep his health independent of the wave at which the first speaker broke.
    const { speed, hp } = enemies.robe
    Object.assign(this.singer, { speed, hp, max: hp, next: this.t + 1, dir: Math.PI })
    this.effect('bass', this.singer, 0.42, { r })
    if (accessible(this.hero, landingZone, r)) this.hurt(10)
  }
  concert() {
    const p = this.hero
    const active = this.speakers.filter((s) => s.hp > 0)
    if (active.length < this.speakers.length && !this.singer) this.leaveStage()
    if (!active.length && this.tally >= this.quota && this.singer?.hp <= 0) {
      this.warnings = []
      this.phase = 'boss'
      // In the open, where no roof hides his entrance.
      this.spawn('boss', { x: -859, z: -180 })
      this.boss = this.mobs.at(-1)
      // Split the original 2600 HP between the two encounters.
      this.boss.hp = this.boss.max = 2600 - enemies.robe.hp
      this.effect('bass', this.boss, 0.5, { r: 3.8 })
      this.guide = null
      this.route = []
      this.notice('¡El Revisor pide los billetes!', 2.6)
      return
    }
    if (active.length && this.guide?.target.hp <= 0) this.track(active[0])
    if (!active.length && this.guide) {
      this.guide = null
      this.route = []
    }
    if (active.length && !this.leap && this.t >= this.nextSound) {
      // With one speaker left, the bass also falls where you were going to run.
      const ahead = active.length === 1 && p.moving ? advance(p, this.walk, 4.6) : null
      this.warnings.push({ x: p.x, z: p.z, r: 3.6, end: this.t + 1.35 })
      if (ahead) this.warnings.push({ ...ahead, r: 3, end: this.t + 1.35 })
      this.nextSound = this.t + (active.length === 2 ? 3 : 2.3)
    }
    this.warnings = this.warnings.filter((w) => {
      if (w.end > this.t) return true
      this.effect('bass', w, 0.38, { r: w.r })
      if (accessible(w, p, w.r)) this.hurt(18)
      return false
    })
  }
  hit(target, damage, push) {
    if (target.kind !== 'amp') return super.hit(target, damage, push)
    if (target.hp <= 0) return
    target.hp = Math.max(0, target.hp - damage)
    target.flash = this.t + 0.12
    this.effect(target.hp ? 'hit' : 'pop', target, 0.32, { big: !target.hp })
  }
  // What the hands ask for, or the nearest target when the game aims.
  intent() {
    const { hero: p, aim, arms } = this
    if (aim) return { ...aim, walk: this.walk }
    const target = closest(p, this.targets, arms.range)
    if (target) p.dir = angle(p, target)
    return {
      auto: true,
      target,
      dir: p.dir,
      reach: target ? distance(p, target) : 6,
      hold: !!target,
      walk: this.walk,
    }
  }
  primary(dt) {
    this.arms.use(this, this.intent(), dt)
    if (this.hero.look === 'david') {
      const rushing = this.t < this.dashEnd
      if (rushing) slice(this)
      else if (this.rushing) {
        burst(this)
        this.sliced.clear()
      }
      this.rushing = rushing
    }
    if (this.shots.length) this.shots = this.shots.filter((b) => fly(this, b, dt))
  }
}

// A standalone rehearsal from the 3D tour. Use the same concert and enemies as the chapter.
export class Rehearsal extends Chapter {
  duration = 150
  constructor(look, random) {
    super(look, 0, random, null, corb)
    this.restore({
      level: 8,
      need: 26,
      wave: 2,
      kills: 0,
      ranks: { ...this.ranks, fan: 2, tempo: 2, watt: 2, shoes: 1 },
    })
  }
}

// Any weapon, a crowd and no consequences.
export class Practice extends Chapter {
  duration = Infinity
  waves = [[0, '']]
  maxMobs = 16
  pace = 1
  tough = 1
  phase = 'practice'
  sites = []
  constructor(look, random) {
    super(look, 0, random, null, start)
    this.notice(this.weapon.weapon, 1.6)
  }
  get rhythm() {
    return 2.6
  }
  get goal() {
    return this.weapon.verb
  }
  arm(look) {
    super.arm(look)
    this.nextHit = this.nextDash = 0
  }
  advance() {}
  hurt() {}
  loot() {
    this.drops = []
  }
}
