import test from 'node:test'
import assert from 'node:assert/strict'
import { Chapter } from '../src/chapter.js'
import { finishRun, ids } from '../src/crew.js'
import { opening, concert } from '../src/story.js'
import { campanar, amps, stage, corb, rescue } from '../src/locations.js'
import { walkable, clear } from '../src/navigation.js'
import { seeded } from '../src/paving.js'

test('El capítulo empieza en la terraza, Nico espera en la playa y el escenario tiene colisión', () => {
  const g = new Chapter('tu', 0, seeded(3))
  assert.equal(g.hero.x, campanar.x)
  assert.equal(g.hero.z, campanar.z)
  assert.equal(g.guide.target, corb)
  assert.ok(g.remaining > 80 && g.remaining < 110)
  for (const p of [campanar, corb, ...amps, rescue, ...g.sites]) assert.ok(walkable(p.x, p.z))
  assert.ok(!walkable(stage.x, stage.z))
  for (let i = 1; i < g.route.length; i++) assert.ok(clear(g.route[i - 1], g.route[i]))
  assert.ok(!opening('tu').flat().join(' ').toLowerCase().includes('nico'))
  assert.match(concert('tu').flat().join(' '), /Spotify/)
  assert.equal(ids.length, 9)
})

test('Sobrevivir hasta el cierre no cuenta como rescate y la viñeta detiene el reloj', () => {
  const g = new Chapter('tu', 0, seeded(6))
  Object.assign(g.hero, corb)
  g.step(1 / 60)
  assert.equal(g.state, 'scene')
  const t = g.t
  g.step(1, 1, 1)
  assert.equal(g.t, t)
  g.beginConcert()
  assert.equal(g.phase, 'concert')
  assert.equal(g.guide.target, g.speakers[0])
  g.t = g.duration - 0.01
  g.step(1 / 60)
  assert.equal(g.state, 'lost')
  assert.deepEqual(finishRun({}, g), [])
})

test('El aviso de graves se puede esquivar y no se rescata al amigo con un altavoz activo', () => {
  const g = new Chapter('tu', 0, seeded(9))
  Object.assign(g.hero, corb)
  g.step(1 / 60)
  g.beginConcert()
  g.hurtEnd = 0
  g.mobs = []
  g.nextHit = 999
  g.nextSound = g.t
  g.step(1 / 60)
  const hp = g.hero.hp
  assert.equal(g.warnings.length, 1)
  const warning = g.warnings[0]
  Object.assign(g.hero, rescue)
  g.hit(g.speakers[1], 1e3)
  g.t = warning.end
  g.step(1 / 60)
  assert.equal(g.hero.hp, hp)
  assert.equal(g.phase, 'concert')
  assert.equal(g.state, 'playing')
  g.warnings.push({ ...rescue, r: 3.6, end: g.t })
  g.step(1 / 60)
  assert.equal(g.hero.hp, hp - 18)
  g.hit(g.speakers[0], 1e3)
  g.step(1 / 60)
  assert.equal(g.phase, 'rescue')
  g.step(1 / 60)
  assert.equal(g.state, 'won')
})

// Drive towards the next visible bend at normal walking speed. No teleport,
// stat edits or skipped encounters in this test, even for the beach character.
test('Las nueve armas permiten ir andando al concierto, romper los altavoces y llegar al amigo', () => {
  const stats = { unlocked: ['tu'], winners: [], rescues: 0 }
  for (const id of ids) {
    const g = new Chapter(id, 0, seeded(1))
    assert.equal(g.friend, id === 'fede' ? 'tu' : 'fede')
    let dialogue = 0
    for (let i = 0; i < 60 * 90; i++) {
      if (g.state === 'scene') {
        dialogue++
        g.beginConcert()
      }
      if (g.state === 'upgrade') {
        if (g.ranks.fan < 4) assert.equal(g.choices[0], 'fan')
        g.choose(0)
      }
      if (g.state !== 'playing') break
      const p = g.hero,
        tar = g.guide.path(p)[1]
      const dx = tar.x - p.x,
        dz = tar.z - p.z,
        r = Math.max(0.2, Math.hypot(dx, dz))
      g.step(1 / 60, dx / r, dz / r)
    }
    assert.equal(dialogue, 1, id)
    assert.equal(g.state, 'won', id)
    assert.equal(g.phase, 'rescue', id)
    assert.ok(g.speakers.every((s) => s.hp === 0))
    assert.ok(g.sites.every((s) => s.used))
    assert.ok(g.ranks.fan >= 2)
    const unlocked = finishRun(stats, g)
    if (id === 'tu') assert.ok(unlocked.includes('fede'))
    else assert.ok(!unlocked.includes('fede'))
  }
  assert.ok(stats.unlocked.includes('javier'))
  assert.ok(stats.unlocked.includes('pepe'))
  assert.ok(!stats.unlocked.includes('nico'))
})

test('El mando perfora, el tiro frontal se para en el primero y la pizza vuelve', () => {
  for (const id of ['tu', 'david', 'javier']) {
    const g = new Chapter(id, 0, seeded(1))
    Object.assign(g.hero, { x: -855, z: -182, dir: 0 })
    const targets = [2, 4, 6].map((d) => ({ kind: 'fiber', x: g.hero.x + d, z: g.hero.z, hp: 100 }))
    g.fire(targets)
    for (let i = 0; i < 72; i++) {
      g.t += 1 / 60
      g.shots = g.shots.filter((b) => g.fly(b, 1 / 60, targets))
    }
    const hp = targets.map((m) => m.hp)
    if (id === 'tu') assert.deepEqual(hp, [86, 86, 100])
    if (id === 'david') assert.deepEqual(hp, [64, 100, 100])
    if (id === 'javier') assert.ok(hp.every((x) => x === 62))
  }
})
