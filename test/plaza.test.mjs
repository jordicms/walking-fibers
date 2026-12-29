import test from 'node:test'
import assert from 'node:assert/strict'
import { Chapter } from '../src/chapter.js'
import { ids } from '../src/crew.js'
import { campanar, stage, mic, corb, landingZone, terraceAngle } from '../src/locations.js'
import { walkable } from '../src/navigation.js'
import { seeded } from '../src/paving.js'
import { Plaza } from '../src/plaza.js'
import { opening } from '../src/story.js'
import { figureScale, sizeOf, stageFraming } from '../src/pixel/scale.js'

test('Los personajes se miden en metros y siguen visibles en pantallas pequeñas', () => {
  for (const ppm of [12, 14.4, 26, 32]) {
    assert.ok(Math.abs(38 * figureScale(ppm) - 1.86 * ppm) <= 0.5)
  }
  // Near its own size, the drawing is not resized: at most a fifth away from 1.86 metres.
  for (const ppm of [17.5, 20.4, 22, 24]) assert.equal(figureScale(ppm), 1)
  assert.equal(figureScale(8) * 38, 19)
  assert.ok(sizeOf('robe') > sizeOf('fiber'))
  assert.ok(sizeOf('kid1') < sizeOf('tu'))
})

test('En vertical caben el jugador, el micro y el impacto desde la entrada de El Corb', () => {
  const range = Math.hypot(stage.x - corb.x, stage.z - corb.z)
  for (const angle of [0, 1, 2, 3].map((step) => terraceAngle + (step * Math.PI) / 2)) {
    const side = (p) => (p.x - corb.x) * Math.cos(angle) - (p.z - corb.z) * Math.sin(angle)
    for (const [w, h] of [
      [320, 690],
      [390, 844],
      [412, 915],
    ]) {
      const base = h / 32
      const { zoom, pan } = stageFraming(w, base, range, side(stage))
      assert.ok(Math.abs(pan) * zoom <= 0.15 * w + 0.001)
      assert.ok((Math.abs(side(mic) - pan) + 1) * zoom <= w / 2)
      assert.ok((Math.abs(side(landingZone) - pan) + landingZone.r) * zoom <= w / 2)
      assert.deepEqual(stageFraming(w, base, 30, side(stage)), { zoom: base, pan: 0 })
    }
  }
})

function start(look = 'tu') {
  const game = new Chapter(look, 0, seeded(10))
  return new Plaza(game, opening(look))
}

test('El viernes empieza en la terraza con la peña, las familias y el juego detenido', () => {
  const plaza = start()
  const { game } = plaza
  plaza.auto = false
  plaza.step(20)
  game.step(1, 1, 1, true)
  const actors = plaza.actors()
  assert.equal(actors.filter((a) => a.child).length, 6)
  assert.ok(actors.some((a) => a.id === 'Teresa'))
  assert.ok(actors.some((a) => a.id === 'La mujer de Migue'))
  assert.equal(actors.filter((a) => a.neighbor).length, 16)
  assert.equal(actors.filter((a) => a.zombie).length, 0)
  assert.equal(actors.find((a) => a.active).id, 'fede')
  assert.equal(game.t, 0)
  assert.equal(game.hero.hp, game.maxHealth)
  assert.equal(game.hero.x, campanar.x)
  assert.equal(game.hero.z, campanar.z)
  assert.equal(game.dashEnd, 0)
  assert.equal(game.shots.length, 0)
  plaza.next()
  plaza.next()
  plaza.step(1.3)
  assert.equal(plaza.actors().filter((a) => a.zombie).length, 4)
  assert.ok(plaza.actors().some((a) => a.neighbor && a.running))
  plaza.back()
  assert.equal(plaza.speaker, 'carlos')
  assert.equal(plaza.actors().filter((a) => a.zombie).length, 0)
  assert.equal(plaza.actors().filter((a) => a.neighbor && a.sitting).length, 16)
})

test('El avance automático escenifica todas las frases y entrega los mismos fibers a la partida', () => {
  const plaza = start()
  const { game } = plaza
  const lines = new Set()
  let bite = false
  for (let i = 0; i < 2000 && !plaza.cleared; i++) {
    const actors = plaza.actors()
    for (const a of actors) assert.ok(walkable(a.x, a.z), a.id ?? a.kind)
    if (plaza.canPlay) assert.ok(actors.every((a) => a.player || a.zombie))
    if (!plaza.last) assert.equal(actors.find((a) => a.active)?.id, plaza.speaker)
    lines.add(plaza.index)
    bite ||= actors.some((a) => a.bitten) && actors.some((a) => a.bite)
    plaza.step(0.05)
  }
  assert.ok(plaza.cleared)
  assert.equal(lines.size, plaza.lines.length)
  assert.ok(bite)
  const remaining = plaza.actors()
  assert.deepEqual(
    remaining.filter((a) => !a.zombie).map((a) => a.id),
    ['tu'],
  )
  const zombies = remaining.filter((a) => a.zombie)
  assert.equal(zombies.length, 4)
  assert.equal(game.state, 'intro')
  plaza.release()
  for (const [i, m] of plaza.invaders.entries()) {
    assert.ok(game.mobs.includes(m))
    assert.equal(m.x, zombies[i].x)
    assert.equal(m.z, zombies[i].z)
  }
  assert.equal(game.state, 'playing')
  assert.equal(game.phase, 'terrace')
  assert.equal(game.route.length, 0)
  assert.equal(game.t, 0)
  game.step(1 / 60, 1, 0)
  assert.ok(game.t > 0)
  assert.ok(game.hero.x > campanar.x)
})

test('Aunque se pulsen todas las frases seguidas, el control espera a la última salida con cada protagonista', () => {
  for (const id of ids.filter((id) => id !== 'nico')) {
    const plaza = start(id)
    assert.deepEqual(
      plaza.people
        .filter((a) => ids.includes(a.id))
        .map((a) => a.id)
        .sort(),
      ids.filter((n) => n !== 'nico').sort(),
    )
    while (!plaza.last) {
      assert.ok(
        plaza.actors().some((a) => a.active),
        plaza.speaker,
      )
      plaza.next()
    }
    plaza.next()
    plaza.step(1.2)
    assert.equal(plaza.cleared, false)
    assert.equal(plaza.canPlay, false)
    assert.ok(plaza.actors().some((a) => a.running && !a.zombie))
    plaza.step(1.5)
    assert.equal(plaza.cleared, true)
    assert.equal(plaza.canPlay, true)
    const people = plaza.actors().filter((a) => !a.zombie)
    assert.equal(people.length, 1)
    assert.equal(people[0].id, id)
    assert.equal(people[0].x, campanar.x)
    assert.equal(people[0].z, campanar.z)
  }
})

test('Saltar desde el inicio da el mismo punto de partida que ver la escena', () => {
  const skipped = start('fede')
  skipped.release()
  const full = start('fede')
  while (!full.cleared) full.step(0.2)
  full.actors()
  full.release()
  assert.deepEqual(skipped.game.hero, full.game.hero)
  assert.deepEqual(skipped.game.mobs, full.game.mobs)
  assert.equal(skipped.game.friend, 'tu')
  assert.equal(skipped.game.state, 'playing')
  assert.equal(skipped.game.t, 0)
})
