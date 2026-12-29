import { Chapter, Rehearsal } from './chapter.js'
import { seeded } from './paving.js'
import { economy, hd, light } from './pixel/quality.js'

// Reverse the order at El Corb so one profile isn't always first on a cold device.
export const passes = [
  ...[hd, light, economy].map((profile) => ({ stage: 'Campanar', profile })),
  ...[economy, light, hd].map((profile) => ({ stage: 'El Corb', profile })),
]
export const warmup = 1000,
  sampleTime = 4000

// Fixed steps and the same seed for every replay, including on 120 Hz displays.
// This is an isolated game and has no access to the user's save.
export class Replay {
  tick = 0
  constructor(pass) {
    this.pass = pass
    this.concert = pass.stage === 'El Corb'
    const random = seeded(407)
    const game = (this.game = this.concert ? new Rehearsal('tu', random) : new Chapter('tu', 0, random))
    if (this.concert) game.beginConcert()
    game.hurt = () => {}
    game.need = 1000
    for (let i = 0; i < 20; i++) game.spawn(['fiber', 'roto', 'fiber', 'tren', 'corb'][i % 5])
  }
  advance(elapsed) {
    const g = this.game
    const to = Math.floor((Math.min(elapsed, warmup + sampleTime) * 60) / 1000)
    while (this.tick < to) {
      const t = this.tick++ / 60
      if (this.concert && t < 1.8) {
        const { x, z } = g.speakers[0]
        g.step(1 / 60, 0, 0, false, { dir: Math.atan2(z - g.hero.z, x - g.hero.x), reach: 6, hold: t >= 1 })
      } else {
        const a = this.concert ? 1.38 + (t - 2.65) * 1.25 : t * 1.6
        g.step(1 / 60, Math.cos(a), Math.sin(a), !this.concert && this.tick === 195)
      }
    }
  }
}
