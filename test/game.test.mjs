import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import city from '../data/casco.json' with { type: 'json' }
import { Flow, Guide, walkable, move, clear, start } from '../src/navigation.js'
import { Game, stamp, duration, distance } from '../src/game.js'
import { seeded } from '../src/paving.js'

test('El sector cubre la plaza, los locales, el casco ampliado y el modelo de la iglesia', async () => {
  const [x, z, u, v] = city.bounds
  assert.ok((u - x) * (v - z) > 8 * 117 * 145)
  assert.ok(city.blocks.length > 1200)
  assert.ok(city.trees.length > 100)
  assert.ok(city.roads.some((r) => r.name === 'Carrer Bayer'))
  assert.ok(city.blocks.some((b) => b.church))
  const mesh = await readFile('data/iglesia.bin')
  assert.ok(city.church.count > 5000)
  assert.equal((mesh.length - city.church.count * 9) % 6, 0)
  for (let i = city.church.count * 9; i < mesh.length; i += 2)
    assert.ok(mesh.readUInt16LE(i) < city.church.count)
})
test('Las cuatro rutas salen de la plaza, evitan muros y tienen accesos para la horda', () => {
  const flow = new Flow()
  assert.equal(city.sites.length, 4)
  for (const s of city.sites) {
    assert.ok(walkable(s.x, s.z))
    const path = new Guide(s).path(start)
    assert.equal(path.at(-1), s)
    const p = { ...start }
    for (const a of path.slice(1)) {
      assert.ok(clear(p, a))
      move(p, a.x - p.x, a.z - p.z)
      assert.ok(distance(a, p) < 0.01)
    }
    flow.update(s)
    assert.ok(flow.spawns.length > 50)
  }
})
test('Ni un impulso ni un disparo atraviesan la iglesia', () => {
  const p = { x: -918.5, z: -246 }
  assert.ok(!walkable(-941, -247))
  assert.ok(!clear(p, { x: -970.6, z: -251.9 }))
  move(p, -65, 0)
  assert.ok(p.x > -932 && p.x < -926)
  assert.ok(walkable(p.x, p.z))
})
test('Llegar a El Corb cura, detiene el reloj para elegir y solo se cobra una vez', () => {
  const g = new Game(50, seeded(10))
  const site = g.sites.find((s) => s.name === 'El Corb')
  g.guideTo(site)
  assert.ok(g.route.length >= 2)
  Object.assign(g.hero, { x: site.x, z: site.z, hp: 32 })
  g.step(0.016)
  assert.equal(g.hero.hp, 67)
  assert.equal(g.state, 'upgrade')
  assert.equal(new Set(g.choices).size, 3)
  assert.ok(site.used && !g.route.length)
  const time = g.t
  g.step(0.016)
  assert.equal(g.t, time)
  const id = g.choices[0]
  g.choose(0)
  g.step(0.016)
  assert.equal(g.ranks[id], 1)
  assert.equal(g.level, 2)
  assert.equal(g.state, 'playing')
})
test('El impulso protege y se recarga, el daño y la mejora entre partidas tienen límites', () => {
  const g = new Game(500, seeded(2))
  assert.equal(stamp(49), 0)
  assert.equal(g.hero.hp, 125)
  g.step(1 / 60, 1, 0, true)
  const next = g.nextDash
  g.hurt(10)
  g.step(1 / 60, 1, 0, true)
  assert.equal(g.nextDash, next)
  assert.equal(g.hero.hp, 125)
  for (let j = 0; j < 20; j++) g.step(1 / 60)
  g.hurt(10)
  g.hurt(10)
  assert.equal(g.hero.hp, 115)
  g.hurtEnd = 0
  g.hurt(118)
  assert.equal(g.state, 'lost')
  assert.equal(g.hero.hp, 0)
  const again = new Game(0)
  assert.equal(again.kills, 0)
  assert.equal(again.hero.hp, 100)
})
test('Una partida con movimiento normal llega al amanecer y cruza las cinco oleadas', () => {
  const g = new Game(0, seeded(4)),
    seen = new Set()
  for (let j = 0; j < duration * 60 + 2; j++) {
    const { hero: p, t } = g
    const a = Math.atan2(-247 + 7 * Math.sin(t * 0.73) - p.z, -918 + 7 * Math.cos(t * 0.73) - p.x)
    g.step(1 / 60, Math.cos(a), Math.sin(a))
    if (g.state === 'upgrade') {
      const priority = {
        disco: 8,
        tempo: 6,
        watt: 5,
        sub: 7,
        shoes: 2,
        magnet: 3,
        fan: 4,
        health: p.hp < 73 ? 10 : 1,
      }
      const best = g.choices.reduce((a, b) => (priority[b] - g.ranks[b] > priority[a] - g.ranks[a] ? b : a))
      g.choose(g.choices.indexOf(best))
    }
    for (const m of g.mobs) {
      seen.add(m.kind)
      assert.ok(walkable(m.x, m.z))
    }
    if (g.state !== 'playing') break
  }
  assert.equal(g.state, 'won')
  assert.deepEqual(seen, new Set(['fiber', 'roto', 'tren', 'corb', 'boss']))
  assert.ok(g.kills > 100 && g.level > 5)
})
