import test from 'node:test'
import assert from 'node:assert/strict'
import { Chapter, Practice, Rehearsal, quotas } from '../src/chapter.js'
import { finishRun, ids, crew } from '../src/crew.js'
import { opening, concert } from '../src/story.js'
import { campanar, amps, stage, corb, rescue, mic, landingZone } from '../src/locations.js'
import { Guide, walkable, clear } from '../src/navigation.js'
import { seeded } from '../src/paving.js'
import { play } from './player.mjs'

const still = { dir: 0, reach: 6, hold: false }
const fire = { dir: 0, reach: 6, hold: true }
// Reach a stage as the rules ask: with its zombies down.
function clearStage(g) {
  g.kills = g.since + g.quota
  g.step(1 / 60, 0, 0, false, still)
}
function atConcert(look = 'tu', seed = 6) {
  const g = new Chapter(look, 0, seeded(seed))
  clearStage(g)
  Object.assign(g.hero, corb)
  clearStage(g)
  assert.equal(g.state, 'scene')
  g.beginConcert()
  return g
}
// An empty street with whoever we want on it.
function lane(look, spots) {
  const g = new Chapter(look, 0, seeded(1))
  Object.assign(g.hero, { x: -855, z: -182, dir: 0 })
  g.mobs = []
  g.maxMobs = 0
  for (const d of spots) {
    g.spawn('fiber', { x: g.hero.x + d, z: g.hero.z })
    Object.assign(g.mobs.at(-1), { hp: 1e4, max: 1e4, speed: 0, at: d })
  }
  g.lost = () => g.mobs.map((m) => Math.round(m.max - m.hp))
  g.run = (seconds, aim, dx = 0, dz = 0) => {
    for (let i = 0; i < seconds * 60; i++) g.step(1 / 60, dx, dz, false, aim)
  }
  g.hurtEnd = 1e9
  return g
}

test('El capítulo empieza en la terraza, Nico espera en la playa y el escenario tiene colisión', () => {
  const g = new Chapter('tu', 0, seeded(3))
  assert.equal(g.hero.x, campanar.x)
  assert.equal(g.hero.z, campanar.z)
  assert.equal(g.phase, 'terrace')
  assert.equal(g.route.length, 0)
  clearStage(g)
  assert.equal(g.phase, 'street')
  assert.equal(g.guide.target, corb)
  assert.ok(g.remaining > 80 && g.remaining < 110)
  for (const p of [campanar, corb, ...amps, rescue, ...g.sites]) assert.ok(walkable(p.x, p.z))
  assert.ok(!walkable(stage.x, stage.z))
  for (let i = 1; i < g.route.length; i++) assert.ok(clear(g.route[i - 1], g.route[i]))
  assert.ok(!opening('tu').flat().join(' ').toLowerCase().includes('nico'))
  assert.match(concert('tu').flat().join(' '), /Spotify/)
  assert.equal(ids.length, 9)
})

test('El Corb no abre hasta que se cumple el número de zombis', () => {
  const g = new Chapter('tu', 0, seeded(6))
  Object.assign(g.hero, corb)
  g.step(1 / 60, 0, 0, false, still)
  assert.equal(g.phase, 'terrace')
  clearStage(g)
  g.kills = g.since + quotas.street - 1
  g.messageEnd = 0
  g.step(1 / 60, 0, 0, false, still)
  assert.equal(g.state, 'playing')
  assert.match(g.message, /faltan 1 /)
  clearStage(g)
  assert.equal(g.state, 'scene')
})

test('Sobrevivir hasta el cierre no cuenta como rescate y la viñeta detiene el reloj', () => {
  const g = new Chapter('tu', 0, seeded(6))
  clearStage(g)
  Object.assign(g.hero, corb)
  clearStage(g)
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

test('El aviso de graves se puede esquivar', () => {
  const g = atConcert('tu', 9)
  g.hurtEnd = 0
  g.mobs = []
  g.maxMobs = 0
  g.nextSound = g.t
  g.step(1 / 60, 0, 0, false, still)
  const hp = g.hero.hp
  assert.equal(g.warnings.length, 1)
  const warning = g.warnings[0]
  Object.assign(g.hero, rescue)
  g.t = warning.end
  g.nextSound = 1e9
  g.step(1 / 60, 0, 0, false, still)
  assert.equal(g.hero.hp, hp)
  g.warnings.push({ ...rescue, r: 3.6, end: g.t })
  g.step(1 / 60, 0, 0, false, still)
  assert.equal(g.hero.hp, hp - Math.round(18 * g.harm))
})

test('Desde el paseo se puede ensayar el mismo concierto con cualquier personaje', () => {
  for (const id of ids) {
    const g = new Rehearsal(id, seeded(12))
    assert.equal(g.state, 'scene')
    assert.equal(g.hero.look, id)
    assert.equal(g.hero.x, corb.x)
    assert.equal(g.hero.z, corb.z)
    assert.equal(g.frontman, mic)
    g.beginConcert()
    assert.equal(g.state, 'playing')
    assert.equal(g.phase, 'concert')
    assert.equal(g.tally, 0)
    assert.equal(g.level, 8)
    assert.equal(g.duration, 150)
    assert.ok(g.route.length)
    g.hit(g.speakers[0], 1000)
    g.step(1 / 60, 0, 0, false, still)
    assert.ok(g.leap)
  }
})

test('Al romper un altavoz el cantante salta una sola vez, aterriza fuera del escenario y ataca', () => {
  for (const first of [0, 1]) {
    const g = atConcert()
    g.mobs = []
    g.maxMobs = 0
    g.nextSound = 1e6
    g.hurtEnd = 0
    assert.deepEqual(g.frontman, mic)
    assert.ok(walkable(landingZone.x, landingZone.z))
    Object.assign(g.hero, { x: landingZone.x - 0.35, z: landingZone.z })
    const startHp = g.hero.hp
    const step = (n) => {
      for (let i = 0; i < n; i++) g.step(1 / 60, 0, 0, false, still)
    }
    g.hit(g.speakers[first], 1e4)
    step(1)
    const leap = g.leap
    assert.ok(leap)
    step(60)
    assert.ok(g.frontman.y > mic.y)
    assert.ok(g.frontman.x < mic.x && g.frontman.x > landingZone.x)
    assert.equal(g.mobs.length, 0)
    assert.equal(g.hero.hp, startHp)
    g.hit(g.speakers[1 - first], 1e4)
    step(32)
    assert.equal(g.frontman, null)
    assert.equal(g.leap, null)
    assert.equal(g.singer.kind, 'robe')
    assert.ok(g.hero.hp < startHp)
    assert.equal(g.mobs.filter((m) => m.kind === 'robe').length, 1)
    step(67)
    assert.ok(g.singer.warning?.radius)
    assert.equal(g.phase, 'concert')
    const retry = new Chapter('tu', 0, seeded(10), g.checkpoint)
    retry.beginConcert()
    assert.equal(retry.singer, null)
    assert.equal(retry.leap, null)
    assert.deepEqual(retry.frontman, mic)
    assert.ok(retry.speakers.every((m) => m.hp === m.max))
  }
})

test('Al amigo solo se le rescata tras los altavoces, la pista, Robe y el Revisor', () => {
  const g = atConcert()
  g.mobs = []
  g.maxMobs = 0
  Object.assign(g.hero, rescue)
  const tick = () => {
    g.nextSound = 1e9
    g.step(1 / 60, 0, 0, false, still)
  }
  g.hit(g.speakers[0], 1e4)
  g.kills = g.since + g.quota
  tick()
  assert.equal(g.phase, 'concert')
  g.hit(g.speakers[1], 1e4)
  g.kills = g.since + g.quota - 1
  tick()
  assert.equal(g.phase, 'concert')
  assert.match(g.goal, /pista/)
  g.kills++
  for (let i = 0; i < 94; i++) tick()
  assert.equal(g.phase, 'concert')
  assert.match(g.goal, /Robe/)
  assert.ok(g.singer.hp > 0)
  g.hit(g.singer, 1e5)
  tick()
  assert.equal(g.phase, 'boss')
  assert.equal(g.boss.max + g.singer.max, 2600)
  tick()
  assert.equal(g.state, 'playing')
  const before = g.mobs.length
  g.hit(g.boss, g.boss.max * 0.6)
  tick()
  assert.equal(g.mobs.length, before + 6)
  g.hit(g.boss, 1e5)
  tick()
  assert.equal(g.phase, 'rescue')
  tick()
  assert.equal(g.state, 'won')
})

test('Quien cae en el concierto vuelve al concierto con lo que tenía', () => {
  const g = atConcert('fede')
  assert.ok(g.checkpoint)
  g.ranks.fan = 4
  const saved = { ...g.checkpoint, ranks: { ...g.checkpoint.ranks, watt: 2 }, kills: 130, level: 6 }
  const again = new Chapter('fede', 0, seeded(2), saved)
  again.beginConcert()
  assert.equal(again.state, 'playing')
  assert.equal(again.phase, 'concert')
  assert.equal(again.level, 6)
  assert.equal(again.ranks.watt, 2)
  assert.equal(again.ranks.fan, 0)
  assert.equal(again.counted, 130)
  assert.equal(again.tally, 0)
  assert.equal(again.hero.hp, again.maxHealth)
  assert.ok(again.duration - again.t >= 150)
  again.ranks.watt = 5
  assert.equal(saved.ranks.watt, 2)
})

// The complaint that started it all: running to the end used to win every time.
test('Correr hasta el final sin pelear no gana con ninguna arma', () => {
  for (const id of ids) {
    const g = new Chapter(id, 0, seeded(1)),
      way = new Guide(corb)
    for (let i = 0; i < 60 * 60 && g.state === 'playing'; i++) {
      const p = g.hero,
        to = (g.guide ?? way).path(p)[1] ?? p
      const dx = to.x - p.x,
        dz = to.z - p.z,
        r = Math.max(0.2, Math.hypot(dx, dz))
      g.step(1 / 60, dx / r, dz / r, false, still)
      if (g.state === 'upgrade') g.choose(0)
    }
    assert.ok(['terrace', 'street'].includes(g.phase), id)
    assert.notEqual(g.state, 'won', id)
  }
})

test('Con las manos quietas solo ataca Carlos, y las demás van hacia donde se apunta', () => {
  for (const id of ids) {
    const g = lane(id, [3, 4.5])
    g.run(2, still)
    const idle = g.lost().some((x) => x > 0)
    assert.equal(idle, id === 'carlos', id)
    if (['carlos', 'migue'].includes(id)) continue
    // Behind them: nobody there.
    const away = { ...fire, dir: Math.PI, reach: 8 }
    g.run(1.2, away)
    g.run(0.1, { ...away, hold: false })
    if (id !== 'fede') assert.ok(!g.lost().some((x) => x > 0), id)
    g.shots = []
    g.run(1.2, { ...fire, reach: 3.5 })
    g.run(1, still)
    assert.ok(g.lost()[0] > 0, id)
  }
})

test('Un destello por ráfaga sigue al proyectil central y avisa del calor antes del bloqueo', () => {
  for (const hot of [false, true]) {
    const g = lane('tu', [])
    g.ranks.fan = 2
    g.heat = hot ? 0.72 : 0
    g.step(1 / 60, 0, 0, false, fire)
    const flashes = g.fx.filter((f) => f.type === 'shot')
    assert.equal(flashes.length, 1)
    assert.equal(g.shots.length, 3)
    assert.equal(flashes[0].a, g.shots[0].a)
    assert.equal(flashes[0].hot, hot)
    assert.ok(g.shots.every((b) => b.hot === hot))
    assert.ok(!g.jammed)
  }
})

test('Al chocar contra la pared saltan chispas y la pizza da la vuelta', () => {
  for (const id of ['tu', 'david', 'nico', 'javier']) {
    const g = lane(id, [])
    g.hero.x = -864
    g.step(1 / 60, 0, 0, false, { ...fire, dir: Math.PI })
    const dir = g.shots[0].a
    g.run(0.15, still)
    const chips = g.fx.filter((f) => f.type === 'chips')
    if (id === 'javier') {
      assert.equal(chips.length, 0)
      assert.ok(g.shots[0].back)
    } else {
      assert.equal(g.shots.length, 0)
      assert.equal(chips.length, 1)
      assert.equal(chips[0].a, dir)
      assert.ok(walkable(chips[0].x, chips[0].z))
    }
    g.run(0.25, still)
    assert.equal(g.shots.length, 0)
    assert.ok(!g.fx.some((f) => f.type === 'chips'))
  }
})

test('El mando se quema si no se suelta y vuelve al enfriarse', () => {
  const g = lane('tu', [])
  g.run(6, fire)
  assert.ok(g.lastShot > 0)
  g.heat = 0.99
  g.jammed = false
  g.nextHit = 0
  g.run(0.05, fire)
  assert.ok(g.jammed)
  const last = g.lastShot
  g.run(0.8, fire)
  assert.equal(g.lastShot, last)
  g.run(1.5, still)
  assert.ok(!g.jammed)
  g.run(0.1, fire)
  assert.ok(g.lastShot > last)
})

test('El grito cargado llega más lejos y pega más que el corto', () => {
  const quick = lane('rafa', [3, 7.5])
  quick.run(0.15, fire)
  quick.run(0.1, still)
  const full = lane('rafa', [3, 7.5])
  full.run(1.2, fire)
  assert.deepEqual(full.lost(), [0, 0])
  full.run(0.1, still)
  assert.ok(quick.lost()[0] > 0 && quick.lost()[1] === 0)
  assert.ok(full.lost()[0] > 2 * quick.lost()[0] && full.lost()[1] > 0)
})

test('Hay un solo balón y recogerlo sube la racha', () => {
  const g = lane('fede', [4])
  g.run(0.1, fire)
  assert.equal(g.shots.length, 1)
  for (let i = 0; i < 40; i++) {
    g.step(1 / 60, 0, 0, false, fire)
    assert.ok(g.shots.length <= 1)
  }
  g.shots = []
  g.combo = 0
  g.nextHit = 0
  g.run(0.05, fire)
  g.shots[0].loose = g.t
  g.run(0.3, still)
  Object.assign(g.hero, { x: g.shots[0]?.x ?? g.hero.x, z: g.shots[0]?.z ?? g.hero.z })
  g.run(0.05, still)
  assert.equal(g.combo, 1)
  assert.equal(g.shots.length, 0)
})

test('El impulso de David corta a los que cruza y se recarga si cae alguno', () => {
  const g = lane('david', [2, 3.5])
  g.step(1 / 60, 1, 0, true, still)
  g.run(0.25, still, 1, 0)
  assert.ok(g.lost().every((x) => x === crew.david.damage))
  assert.ok(g.nextDash > g.t + 1)
  const other = lane('david', [2])
  other.mobs[0].hp = 1
  other.step(1 / 60, 1, 0, true, still)
  other.run(0.25, still, 1, 0)
  assert.ok(other.nextDash <= other.t)
})

test('El arpón atraviesa la fila, la pizza vuelve y las piezas se encienden entre sí', () => {
  const nico = lane('nico', [2, 4, 6])
  nico.run(0.7, fire)
  assert.ok(nico.lost().every((x) => x === crew.nico.damage))
  const pizza = lane('javier', [2, 4, 6])
  pizza.run(0.05, fire)
  pizza.run(1.6, still)
  assert.equal(pizza.shots.length, 0)
  assert.ok(pizza.lost().every((x) => x === Math.round(crew.javier.damage * 2.6)))
  const mines = lane('migue', [])
  mines.run(1.7, fire, -1, 0)
  const laid = mines.shots.length
  assert.ok(laid >= 4 && laid <= 6)
  mines.spawn('fiber', { ...mines.shots[0] })
  mines.mobs[0].hp = 1e4
  mines.run(1, still)
  assert.ok(mines.shots.length < laid - 1)
})

test('En el campo de tiro no se pierde, no se sube de nivel y se puede cambiar de arma', () => {
  const g = new Practice('tu', seeded(4))
  for (const id of ids) {
    g.arm(id)
    for (let i = 0; i < 240; i++) g.step(1 / 60, 0, 0, false, { ...fire, hold: i % 80 < 70 })
    assert.equal(g.hero.look, id)
  }
  assert.equal(g.state, 'playing')
  assert.equal(g.hero.hp, g.maxHealth)
  assert.equal(g.level, 1)
})

// Skill has to matter: whoever plays well finishes, and whoever plays badly usually does not.
test('El capítulo se puede terminar, pero hay que jugar bien', () => {
  const wins = (kind) =>
    ['tu', 'javier', 'migue'].reduce(
      (sum, id) => sum + [1, 2, 3].filter((seed) => play(id, seed, kind).g.state === 'won').length,
      0,
    )
  const [bad, good] = [wins('torpe'), wins('fino')]
  assert.ok(good >= 5, 'fino: ' + good + '/9')
  assert.ok(bad <= 4 && bad < good, 'torpe: ' + bad + '/9')
})

test('Ganar abre personajes y perder no', () => {
  const stats = { unlocked: ['tu'], winners: [], rescues: 0 }
  const g = atConcert()
  assert.deepEqual(finishRun(stats, g), [])
  Object.assign(g, { state: 'won', t: 119, kills: 250 })
  g.ranks.fan = 4
  assert.deepEqual(finishRun(stats, g).sort(), ['david', 'fede', 'migue', 'rafa'])
  Object.assign(g, { t: 200, kills: 190 })
  g.hero.look = 'fede'
  assert.deepEqual(finishRun(stats, g), ['javier'])
  assert.deepEqual(finishRun(stats, g), ['pepe'])
  assert.ok(!stats.unlocked.includes('nico'))
})
