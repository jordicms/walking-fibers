import test from 'node:test'
import assert from 'node:assert/strict'
import { Recording, idleRate, reportText, summarize } from '../src/metrics.js'
import { Replay, passes, sampleTime, warmup } from '../src/benchmark.js'
import { AdaptiveQuality, economy, hd, light } from '../src/pixel/quality.js'

test('A 30 FPS estables se conserva la imagen en HD y Ligero, incluso con un tirón aislado', () => {
  for (const mode of [hd, light]) {
    const quality = new AdaptiveQuality(mode === light)
    for (let i = 0; i < 360; i++) {
      quality.sample(i === 80 ? 67 : [33, 33, 34][i % 3])
      assert.equal(quality.current, mode)
    }
  }
})

test('Ante caídas repetidas se quitan los reflejos antes de bajar la resolución', () => {
  const q = new AdaptiveQuality(false)
  // Ten intervals out of every hundred miss a frame at 30 Hz.
  for (let i = 0; i < 45; i++) q.sample(i % 10 === 0 ? 50 : 33)
  assert.equal(q.current, light)
  assert.equal(q.current.coarse, false)
  assert.equal(q.current.reflections, false)
  for (let i = 0; i < 40; i++) q.sample(42)
  assert.equal(q.current, economy)
  assert.equal(q.current.coarse, true)
  q.cut()
  for (let i = 0; i < 80; i++) q.sample(16)
  assert.equal(q.current, economy)
  for (let i = 0; i < 300; i++) q.sample(16)
  assert.equal(q.current, light)
  for (let i = 0; i < 380; i++) q.sample(16)
  assert.equal(q.current, hd)
  q.reset(true)
  for (let i = 0; i < 40; i++) q.sample(50)
  assert.equal(q.current, economy)
  q.cut()
  for (let i = 0; i < 800; i++) q.sample(16)
  assert.equal(q.current, light)
})

test('Un bloqueo largo no reduce el detalle, pero un atasco sostenido activa el ahorro', () => {
  const q = new AdaptiveQuality(true)
  q.sample(1100)
  for (let i = 0; i < 38; i++) q.sample(33)
  assert.equal(q.current, light)
  for (let i = 0; i < 6; i++) q.sample(260)
  assert.equal(q.current, economy)
})

test('La referencia de Safari se mide sin mezclarla con las seis peleas', () => {
  for (const hz of [30, 60, 120]) {
    const timestamps = Array.from({ length: 1 + hz * 0.8 }, (_, i) => 500 + Math.round((i * 1000) / hz))
    assert.equal(idleRate(timestamps), hz)
  }
  assert.equal(idleRate([0, 40]), null)
  assert.match(reportText('Automática', [], 30), /Navegador en reposo · 30 FPS/)
  assert.doesNotMatch(reportText('Partida', []), /reposo/)
})

test('El informe calcula FPS sobre el tiempo total y deja los datos ausentes sin estimar', () => {
  assert.equal(summarize([]), null)
  const rows = [10, 10, 20, 50, 160].map((dt, time) => ({
    dt,
    time,
    enemies: time + 1,
    effects: 2,
    resolution: '340x600',
    touch: time ? null : 0,
  }))
  const r = summarize(rows)
  assert.deepEqual([r.fps, r.p50, r.p95, r.p99, r.stalls, r.worstAt], [20, 20, 160, 160, 1, 4])
  assert.deepEqual([r.touch, r.touchCount, r.gpu, r.gpuCount], [0, 1, null, 0])
  assert.match(reportText('Prueba', [r]), /GPU n\/d \(0\)/)
})

test('Se conservan los tirones largos y se descartan el tiempo en pausa y los toques pendientes', () => {
  const rec = new Recording()
  rec.start(100, 'Calle', 'Ligero')
  rec.tick(460)
  rec.start(460, 'Calle', 'Ligero')
  rec.input = 1
  rec.cut()
  rec.tick(5000)
  rec.start(5000, 'Calle', 'Ahorro')
  rec.tick(5020)
  assert.equal(rec.elapsed, 380)
  const rows = rec.finish()
  assert.deepEqual(
    rows.map((r) => [r.profile, r.max, r.touchCount]),
    [
      ['Ligero', 360, 0],
      ['Ahorro', 20, 0],
    ],
  )
})

test('Se recogen solo tiempos de GPU válidos, sin esperar al controlador', async () => {
  let ready = false,
    invalid = false,
    queries = 0,
    active = 0
  const gl = {
    getExtension: () => ({}),
    isContextLost: () => false,
    createQuery: () => ({ id: ++queries }),
    beginQuery: () => active++,
    endQuery: () => active--,
    QUERY_RESULT_AVAILABLE: 1,
    QUERY_RESULT: 2,
    getQueryParameter: (q, key) => {
      if (key === 1) return ready
      assert.ok(ready && !invalid)
      return 4200000
    },
    getParameter: () => invalid,
    deleteQuery: () => queries--,
  }
  const rec = new Recording(gl)
  for (const at of [0, 100, 200, 300]) {
    ready = at >= 200
    invalid = at === 300
    rec.tick(at)
    rec.start(at, 'Calle', 'Ligero')
    rec.drawing()
    rec.painted({ rig: { cols: 200, rows: 420 } }, { mobs: [], fx: [], t: at / 1000 })
    await Promise.resolve()
    assert.equal(active, 0)
    assert.equal(queries, 1)
  }
  rec.tick(400)
  const [row] = rec.finish()
  assert.equal(queries, 0)
  assert.deepEqual([row.gpuCount, row.gpu], [1, 4.2])
})

test('Los tres ajustes reproducen los mismos combates aunque cambie la cadencia del navegador', () => {
  const duration = warmup + sampleTime
  for (const stage of ['Campanar', 'El Corb']) {
    const group = passes.filter((p) => p.stage === stage)
    assert.deepEqual(new Set(group.map((p) => p.profile)), new Set([hd, light, economy]))
    const games = group.map((pass, i) => {
      const replay = new Replay(pass)
      for (let ms = 0; ms < duration; ms += [8, 33, 117][i]) replay.advance(ms)
      replay.advance(duration)
      return replay.game
    })
    for (const game of games) {
      assert.deepEqual(game.hero, games[0].hero)
      assert.deepEqual(game.mobs, games[0].mobs)
      assert.ok(game.kills > 0)
      if (stage === 'El Corb') {
        assert.ok(game.speakers[0].hp <= 0)
        assert.ok(game.singer?.hp > 0)
      }
    }
  }
})
