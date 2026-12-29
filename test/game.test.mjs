import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import city from '../data/casco.json' with { type: 'json' }
import { Flow, Guide, walkable, move, clear, start } from '../src/navigation.js'
import { Game, stamp, duration, distance } from '../src/game.js'
import { tour, stationStop } from '../src/tour.js'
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

test('Los rótulos, los dibujos de Bayer y los monumentos conservan su soporte en la ciudad', async () => {
  const { shops, columns, rows, civic, paintings } = city.streetscape
  assert.ok(shops.length >= 206 && columns * rows >= shops.length)
  assert.ok(shops.some((s) => s.art === 'el-corb'))
  assert.ok(shops.some((s) => s.art === 'la-pimienta-rosa'))
  const slots = []
  for (const block of city.blocks) {
    for (const { edge, side, lo, hi, slot } of block.shops ?? []) {
      const [x, z] = block.p[edge],
        [u, v] = block.p[(edge + 1) % block.p.length]
      assert.equal(Math.abs(side), 1)
      assert.ok(lo >= 0 && hi > lo && hi <= Math.hypot(u - x, v - z) + 0.02, shops[slot].name)
      assert.ok(shops[slot].name && shops[slot].colors.length === 3)
      slots.push(slot)
    }
  }
  assert.deepEqual(
    slots.sort((a, b) => a - b),
    shops.map((_, i) => i),
  )
  assert.equal(city.blocks.filter((b) => b.mural != null).length, 2)
  assert.ok(city.blocks.some((b) => b.train != null))
  for (const id of ['theatre', 'moll', 'townHall', 'station']) {
    assert.ok(city.blocks.some((b) => b.civic === id))
    if (id !== 'station')
      assert.ok(civic[id].labels.length && civic[id].panes.length && civic[id].boxes.length)
  }
  assert.equal(paintings.length, 2)
  for (const id of ['comercios', ...paintings.map((p) => p.id)]) {
    const file = await readFile('data/' + id + '.webp')
    assert.equal(file.toString('ascii', 8, 12), 'WEBP')
  }
})

test('Un coche detiene el impulso y el disparo, pero la horda puede rodearlo', () => {
  assert.equal(city.cars.length, 39)
  for (const car of city.cars) assert.ok(!walkable(car.x, car.z))
  const { x, z } = city.cars[2]
  const left = { x: x - 2.5, z },
    right = { x: x + 2.5, z }
  assert.ok(walkable(left.x, z) && walkable(right.x, z))
  assert.ok(!clear(left, right))
  const player = { ...left }
  move(player, 5, 0)
  assert.ok(player.x < x - 1 && walkable(player.x, z))
  const flow = new Flow()
  flow.update(right)
  assert.ok(flow.toward(left, right))
  const path = new Guide(right).path(left)
  assert.ok(path.length > 2)
  for (let i = 1; i < path.length; i++) assert.ok(clear(path[i - 1], path[i]))
})

test('Las diez vistas permiten empezar en la calle y la estación está conectada con la plaza', () => {
  assert.equal(new Set(tour.map((t) => t.id)).size, 10)
  const back = new Guide(start)
  for (const { id, spawn } of tour) {
    const g = new Game(0, seeded(10), spawn)
    assert.ok(walkable(spawn.x, spawn.z), id)
    assert.equal(distance(spawn, g.hero), 0)
    assert.equal(g.mobs.length, 8, id)
    g.step(1 / 60)
    assert.equal(g.state, 'playing', id)
    const path = back.path(spawn)
    assert.equal(path.at(-1), start, id)
    for (let i = 1; i < path.length; i++) assert.ok(clear(path[i - 1], path[i]), id)
  }
  const game = new Game(0, seeded(40))
  game.guideTo(stationStop)
  assert.equal(game.route.at(-1), stationStop)
  for (const point of game.route.slice(1)) {
    assert.ok(clear(game.hero, point))
    move(game.hero, point.x - game.hero.x, point.z - game.hero.z)
    assert.ok(distance(game.hero, point) < 0.01)
  }
  game.step(1 / 60)
  assert.equal(game.route.length, 0)
  assert.equal(game.level, 1)
  assert.ok(game.sites.every((s) => !s.used))
})
