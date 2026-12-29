import { Chapter, Practice, Rehearsal } from './chapter.js'
import { Aim } from './aim.js'
import { crew, ids, finishRun } from './crew.js'
import { opening, concert, portrait } from './story.js'
import { Plaza } from './plaza.js'
import { PlazaView } from './plaza-view.js'
import cafeAudio from '../art/plaza.mp3'
import rushAudio from '../art/revuelo.mp3'
import { campanar, corb, terraceAngle } from './locations.js'
import { Game, clock, distance, stamp } from './game.js'
import { World, worldVector } from './world.js'
import { drawMap } from './map.js'
import { icon } from './icons.js'
import track from '../art/festival.mp3'
import hit from '../art/onda.mp3'
import { look, wear } from './look.js'
import { moderno } from './pixel/moderno.js'
import city from '../data/casco.json' with { type: 'json' }
import { tour, stationStop } from './tour.js'
import { west, north, east, south } from './navigation.js'
import { seeded } from './paving.js'
import { Replay, passes, sampleTime, warmup } from './benchmark.js'
import { Recording, deviceInfo, idleRate } from './metrics.js'
import { offerTest, showReport } from './meter.js'

wear(moderno)
const $ = (id) => document.getElementById(id)
function distress() {
  const c = document.createElement('canvas'),
    r = seeded(962)
  c.width = 960
  c.height = 450
  const p = c.getContext('2d')
  p.fillStyle = '#171425'
  for (let i = 0; i < 1200; i++) {
    p.save()
    p.translate(r() * 960, r() * 450)
    p.rotate(-r() * 0.57)
    const w = i % 17 ? r() * 3 + 1 : r() * 25 + 6
    p.globalAlpha = 0.4 + r() * 0.6
    p.fillRect(-w, 0, w, r() * 3.5 + 0.7)
    p.restore()
  }
  document.documentElement.style.setProperty('--speckle', 'url(' + c.toDataURL() + ')')
}
distress()

const saveKey = 'walking-fibers-v1'
const stats = {
  selected: 'tu',
  unlocked: ['tu'],
  winners: [],
  rescues: 0,
  total: 0,
  best: 0,
  audio: true,
  assist: false,
  light: matchMedia('(pointer:coarse)').matches,
}
try {
  Object.assign(stats, JSON.parse(localStorage.getItem(saveKey) ?? '{}'))
} catch {}
for (const key of ['unlocked', 'winners'])
  stats[key] = ids.filter((id) => Array.isArray(stats[key]) && stats[key].includes(id))
if (!stats.unlocked.includes('tu')) stats.unlocked.unshift('tu')
if (!stats.unlocked.includes(stats.selected)) stats.selected = 'tu'
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(stats))
  } catch {}
}
const music = new Audio(track)
music.loop = true
const cue = new Audio(hit)
const ambience = new Audio(cafeAudio)
ambience.loop = true
ambience.volume = 0.56
const scramble = new Audio(rushAudio)
scramble.volume = 0.57
cue.preservesPitch = false
function soundEffects(time) {
  if (!stats.audio) return
  const effect = game.fx.find(
    (f) =>
      f.at >= time &&
      ['damage', 'pulse', 'cone', 'trail', 'shot'].includes(f.type) &&
      (f.type !== 'trail' || game.dashEnd - f.at > 0.21),
  )
  if (!effect) return
  cue.currentTime = 0
  cue.playbackRate = { damage: 0.56, pulse: 0.72, cone: 1, trail: 1.55, shot: 1.75 }[effect.type]
  cue.volume = effect.type === 'shot' ? 0.12 : effect.type === 'cone' ? 0.24 : 0.42
  cue.play().catch(() => {})
}
function syncAudio() {
  $('sound').innerHTML = icon(stats.audio ? 'sound' : 'mute')
  $('sound').setAttribute('aria-pressed', String(stats.audio))
  music.volume = view === 'playing' ? 0.28 : 0.12
  if (stats.audio && ['playing', 'upgrade'].includes(view)) music.play().catch(() => {})
  else music.pause()
  if (!stats.audio) cue.pause()
  const onTerrace = stats.audio && view === 'story' && plaza && !document.hidden
  if (onTerrace && pageNumber < 2) ambience.play().catch(() => {})
  else ambience.pause()
  if (!onTerrace || pageNumber < 2) {
    scramble.pause()
    if (pageNumber < 2) scramble.currentTime = 0
  } else if (!scramble.ended) scramble.play().catch(() => {})
}
$('sound').onclick = () => {
  stats.audio = !stats.audio
  save()
  syncAudio()
}
if (!document.fullscreenEnabled) $('full').hidden = true
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('full').hidden = true
  }
}
document.onfullscreenchange = () => {
  $('full').innerHTML = icon(document.fullscreenElement ? 'exit' : 'full')
}

if (!document.createElement('canvas').getContext('webgl2')) {
  document.body.textContent = 'Walking Fibers necesita WebGL 2. Actívalo o prueba con otro navegador.'
  document.body.className = 'unsupported'
  throw new Error('WebGL 2')
}
// The town is always on stage, also behind the menu.
const world = new World($('city'), $('overlay'), stats.light)

let game,
  view,
  prevTime = 0,
  updateAt = 0,
  joy,
  dash = false
const keys = new Set()
const aim = new Aim($('aim'))
function resetInput() {
  keys.clear()
  aim.reset()
  $('sight').hidden = true
  joy = null
  dash = false
  $('stick').hidden = true
}
function show(next, title = '', content = '', style = '') {
  if (view === 'playing') {
    recording?.cut()
    world.rig.quality.cut()
  }
  view = next
  document.body.dataset.view = view
  const walking = view === 'tour'
  $('story').hidden = view !== 'story'
  $('menu').hidden = !!game || walking || view === 'story'
  $('hud').hidden = walking || view === 'story' || !game
  $('tour').hidden = !walking
  $('shade').hidden = !title
  resetInput()
  if (title) {
    const panel = $('panel')
    panel.className = style
    panel.innerHTML = '<h2 id="heading">' + title + '</h2>' + content
    if (!['upgrade', 'won', 'lost'].includes(next)) {
      panel.insertAdjacentHTML(
        'beforeend',
        '<button id="close" class="square" aria-label="Cerrar">' + icon('close') + '</button>',
      )
      $('close').onclick = back
    }
    $('shade').scrollTop = 0
    panel.querySelector(next === 'map' ? '#close' : 'button')?.focus({ preventScroll: true })
  } else {
    $('panel').replaceChildren()
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }
  syncAudio()
}
const btn = (id, text, glyph, alt = false) =>
  '<button id="' + id + '" class="big ' + (alt ? 'secondary' : '') + '">' + icon(glyph) + text + '</button>'
let visiting = 0
function tourHash(id = '') {
  if (!['http:', 'https:'].includes(location.protocol)) return
  history.replaceState(null, '', location.pathname + location.search + (id ? '#' + id : ''))
}
function visit(index) {
  if (!world.renderer) {
    show(
      'credits',
      'Paseo 3D',
      '<p>El paseo necesita un navegador con WebGL 2. Puedes jugar con la vista en planta.</p>',
    )
    return
  }
  visiting = (index + tour.length) % tour.length
  const stop = tour[visiting]
  const concertHere = stop === concertView
  $('rehearse').hidden = !concertHere
  $('startHere').querySelector('span').textContent = concertHere ? 'Supervivencia' : 'Jugar aquí'
  $('startHere').classList.toggle('secondary', concertHere)
  $('tourName').textContent = stop.name
  $('tourStreet').textContent =
    String(visiting + 1).padStart(2, '0') +
    ' / ' +
    String(tour.length).padStart(2, '0') +
    '   ·   ' +
    stop.street
  if (view !== 'tour') {
    show('tour')
    world.resize()
  }
  tourHash(stop.id)
  world.visit(stop)
}
$('walk').onclick = () => visit(0)
$('previous').onclick = () => visit(visiting - 1)
$('next').onclick = () => visit(visiting + 1)
$('leaveTour').onclick = menu
$('startHere').onclick = startGame
$('rehearse').onclick = rehearse
function rehearse() {
  tourHash()
  game = new Rehearsal(stats.selected)
  world.orient(terraceAngle)
  world.resize()
  dressArm()
  story(true)
}
function menu() {
  world.rig.quality.reset(stats.light)
  if (view === 'tour') {
    world.stop = null
    tourHash()
  }
  game = null
  plaza = plazaView = null
  faces()
  music.currentTime = 0
  $('record').hidden = !stats.total
  $('record').innerHTML = icon('skull') + ' Récord · ' + stats.best + ' bajas'
  show('menu')
}
function startGame() {
  const origin = view === 'tour' ? tour[visiting].spawn : undefined
  if (origin) tourHash()
  game = new Game(stats.total, Math.random, origin)
  launch(origin ? tour[visiting].a : undefined)
}
// The weapon, as the HUD shows it.
function dressArm() {
  const range = game instanceof Practice
  $('objective').hidden = !game.phase
  $('arm').querySelector('i').innerHTML = icon(game.weapon?.icon ?? 'horn')
  $('nextArm').hidden = !range
  if (range) $('nextArm').querySelector('span').textContent = game.weapon.name.split(' ·')[0] + ' · Cambiar'
  document.body.classList.toggle('range', range)
}
function practice(id) {
  game = new Practice(id)
  launch(terraceAngle)
}
$('nextArm').onclick = () => {
  if (view !== 'playing') return
  game.arm(ids[(ids.indexOf(game.hero.look) + 1) % ids.length])
  game.notice(game.weapon.weapon, 1.6)
  dressArm()
  updateAt = 0
  document.activeElement?.blur()
}
function launch(angle) {
  show('playing')
  dressArm()
  world.orient(angle)
  world.resize()
  updateAt = 0
  paint()
  prevTime = performance.now()
}
function faces() {
  $('faces').innerHTML = ids
    .map(
      (id) =>
        '<span class="' +
        (id === stats.selected ? 'selected' : '') +
        '">' +
        portrait(id, !stats.unlocked.includes(id)) +
        '</span>',
    )
    .join('')
  $('rosterTitle').innerHTML =
    'La peña · ' + stats.unlocked.length + '/9 <b>' + crew[stats.selected].name + icon('right') + '</b>'
  $('chapterTitle').textContent = stats.selected === 'fede' ? 'Vuelve al Corb' : 'Rescata a Fede'
}
const marks = (h) =>
  '<dl class="marks">' +
  ['Daño', 'Alcance', 'Ritmo']
    .map(
      (name, i) =>
        '<div><dt>' +
        name +
        '</dt><dd aria-label="' +
        h.marks[i] +
        ' de 5">' +
        [1, 2, 3, 4, 5].map((n) => '<i class="' + (n <= h.marks[i] ? 'on' : '') + '"></i>').join('') +
        '</dd></div>',
    )
    .join('') +
  '</dl>'
function selectCrew(id) {
  const grid = ids
    .map(
      (k) =>
        '<button data-hero="' +
        k +
        '" class="' +
        (id === k ? 'active' : '') +
        '" aria-label="' +
        crew[k].name +
        (stats.unlocked.includes(k) ? '' : ' · bloqueado') +
        '" aria-pressed="' +
        (id === k) +
        '">' +
        portrait(k, !stats.unlocked.includes(k)) +
        '<b>' +
        crew[k].name.split(' ·')[0] +
        '</b></button>',
    )
    .join('')
  const h = crew[id],
    available = stats.unlocked.includes(id)
  show(
    'crew',
    'La peña',
    '<div class="crewBody"><div id="grid">' +
      grid +
      '</div><div class="profile"><strong>' +
      h.name +
      '</strong><p>' +
      h.bio +
      '</p><h3>' +
      icon(h.icon) +
      h.weapon +
      '</h3><p class="verb">' +
      h.verb +
      '</p>' +
      marks(h) +
      '<p>' +
      h.aim +
      '</p><p><b>Mejora</b> · ' +
      h.boost +
      '</p>' +
      (available
        ? btn('pick', 'Elegir', 'play')
        : '<div class="condition">' + icon('lock') + h.unlock + '</div>') +
      btn('try', 'Probar arma', 'horn', true) +
      '</div></div>',
    'crewPanel',
  )
  for (const button of document.querySelectorAll('[data-hero]')) {
    button.onclick = () => selectCrew(button.dataset.hero)
    if (button.dataset.hero === id) button.focus({ preventScroll: true })
  }
  $('try').onclick = () => practice(id)
  if (available)
    $('pick').onclick = () => {
      stats.selected = id
      save()
      menu()
    }
}
$('roster').onclick = () => selectCrew(stats.selected)
let lines = [],
  pageNumber = 0,
  plaza = null,
  plazaView = null
function story(atCorb = false) {
  pageNumber = 0
  if (atCorb) {
    lines = concert(game.hero.look)
  } else {
    game = new Chapter(stats.selected, stats.total)
    lines = opening(stats.selected, matchMedia('(pointer:coarse)').matches)
    plaza = new Plaza(game, lines)
    plaza.auto = !matchMedia('(prefers-reduced-motion: reduce)').matches
    world.orient(terraceAngle)
    world.resize()
    plazaView = new PlazaView(world, plaza, $('talking'))
    ambience.currentTime = 0
    scramble.currentTime = 0
  }
  $('story').className = plaza ? 'inPlaza' : 'live'
  $('skipLabel').textContent = 'Saltar escena'
  $('story').dataset.scene = plaza ? 'terrace' : 'corb'
  $('auto').hidden = !plaza
  $('location').textContent = plaza
    ? 'El Campanar · Viernes, 19:42'
    : game instanceof Rehearsal
      ? 'El Corb · Ensayo'
      : 'El Corb · Parodia ficticia'
  show('story')
  readLine()
  prevTime = performance.now()
}
function readLine() {
  const [id, text] = lines[pageNumber],
    h = crew[id]
  $('story').dataset.scene = !plaza ? 'corb' : pageNumber >= 2 ? 'panic' : 'terrace'
  $('talking').innerHTML =
    (!plaza && h ? portrait(id) : '') + '<div><b>' + (h?.name ?? id) + '</b><p>' + text + '</p></div>'
  $('prevLine').disabled = pageNumber === 0
  $('count').textContent = pageNumber + 1 + ' / ' + lines.length
  $('actionText').textContent =
    pageNumber + 1 < lines.length ? 'Siguiente' : plaza ? '¡A jugar!' : '¡Al ataque!'
  $('talking').style.transform = ''
  $('talking').style.visibility = ''
  if (plaza) {
    $('story').classList.toggle('plan', plaza.last)
    $('auto').setAttribute('aria-pressed', String(plaza.auto))
    $('advance').style.setProperty('--elapsed', '0%')
    plazaView.measure()
    plazaView.draw()
    syncAudio()
  }
}
function finishScene() {
  if (view !== 'story') return
  if (plaza) {
    plaza.release()
    plaza = plazaView = null
    dressArm()
  } else game.beginConcert()
  updateAt = 0
  resume()
  paint()
}
function syncPlaza() {
  if (plaza.cleared) return finishScene()
  if (plaza.index !== pageNumber) {
    pageNumber = plaza.index
    readLine()
  }
  if ($('story').classList.contains('ready') !== plaza.canPlay) {
    $('story').classList.toggle('ready', plaza.canPlay)
    $('skipLabel').textContent = plaza.canPlay ? 'Jugar ya' : 'Saltar escena'
  }
  $('story').classList.toggle('leaving', plaza.ending)
  $('talking').style.visibility = plaza.waiting ? 'hidden' : ''
}
function nextLine() {
  if (plaza) {
    plaza.next()
    syncPlaza()
  } else if (pageNumber + 1 === lines.length) finishScene()
  else {
    pageNumber++
    readLine()
  }
}
function previousLine() {
  if (plaza) {
    plaza.back()
    syncPlaza()
  } else if (pageNumber > 0) {
    pageNumber--
    readLine()
  }
}
$('auto').onclick = () => {
  plaza.auto = !plaza.auto
  $('auto').setAttribute('aria-pressed', String(plaza.auto))
}
$('advance').onclick = nextLine
$('prevLine').onclick = previousLine
$('talking').onclick = nextLine
$('story').onclick = (e) => {
  if (plaza && e.target === $('story')) nextLine()
}
$('skip').onclick = finishScene
function playChapter(checkpoint) {
  game = new Chapter(stats.selected, stats.total, Math.random, checkpoint)
  if (checkpoint) game.beginConcert()
  launch(terraceAngle)
}
const advice = () =>
  ({
    terrace: 'No te quedes quieto: rodéalos y dispara mientras te mueves.',
    street: 'Pisa las estrellas para curarte y subir de nivel.',
    concert: 'Esquiva con el impulso cuando se llene el círculo rojo.',
    boss: 'Cuando el Revisor se pare y marque una línea, apártate hacia un lado.',
  })[game.phase] ?? 'Ya casi estaba.'
function chapterResult() {
  const earned = finishRun(stats, game)
  save()
  const win = game.state === 'won',
    asFede = game.hero.look === 'fede'
  const saved = !win && game.checkpoint
  const title = win
    ? asFede
      ? '¡A salvo los dos!'
      : '¡Fede a salvo!'
    : game.t >= game.duration
      ? 'Se acabó el tiempo'
      : 'Te han pillado'
  show(
    game.state,
    title,
    '<span class="eyebrow">' +
      clock(game.t) +
      ' · ' +
      game.kills +
      ' bajas · Nivel ' +
      game.level +
      '</span>' +
      (win
        ? '<div class="quip">' +
          portrait('fede') +
          '<p>«Che, ¿volvemos al Campanar? Me dejé el tercio a medias.»</p></div>'
        : '<p>' + game.goal + '. ' + advice() + '</p>') +
      (earned.length
        ? '<div class="rewards"><strong>Se unen a la peña</strong>' +
          earned.map((id) => '<span>' + portrait(id) + crew[id].name + '</span>').join('') +
          '</div>'
        : '') +
      '<div class="again">' +
      (win && !asFede ? btn('fedeRun', 'Jugar con Fede', 'play') : '') +
      (saved ? btn('again', 'Volver al concierto', 'play') : '') +
      btn(
        'retry',
        win ? 'Jugar otra vez' : saved ? 'Desde el principio' : 'Reintentar',
        'retry',
        win || !!saved,
      ) +
      btn('home', 'Menú', 'exit', true) +
      '</div>',
    'result',
  )
  if ($('fedeRun'))
    $('fedeRun').onclick = () => {
      stats.selected = 'fede'
      save()
      playChapter()
    }
  if (saved) $('again').onclick = () => playChapter(saved)
  $('retry').onclick = () => playChapter()
  $('home').onclick = menu
}

$('start').onclick = () => story()
$('classic').onclick = startGame
$('credits').onclick = () => {
  show(
    'credits',
    'Créditos',
    '<p>Walking Fibers · Benicàssim</p><p>Ciudad adaptada de <a href="https://github.com/jordicms/gtaksim" target="_blank" rel="noopener">Brisa</a> de jordicms, siguiendo el proceso de BeniDOOM.</p><p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap y colaboradores</a> · ODbL<br>Dirección General del Catastro · INSPIRE</p><small>Motor 3D Three.js · Tipografías Jersey y Barlow Condensed. Música y ambientes originales con Sound. <a href="https://commons.wikimedia.org/wiki/File:Extremoduro_logo2.svg" target="_blank" rel="noopener">Logo de Extremoduro</a> de Batamamma. Historia y diálogos de ficción. La aparición de Robe es una parodia.</small>',
  )
}
$('how').onclick = () => {
  const touch = matchMedia('(pointer:coarse)').matches
  const tips = [
    [
      'shoe',
      touch
        ? 'Pulgar izquierdo para moverte. Toca la doble flecha para esquivar.'
        : 'Muévete con WASD o las flechas. Pulsa espacio o el botón derecho para esquivar.',
    ],
    [
      'horn',
      (touch
        ? 'Pulgar derecho para apuntar y atacar. '
        : 'Apunta con el ratón y mantén pulsado para atacar. ') +
        crew[stats.selected].verb +
        '.',
    ],
    ['skull', 'Cada tramo pide un número de zombis. Sin cumplirlo no se abre el siguiente.'],
    [
      'retry',
      touch
        ? 'Toca el nombre de la calle para girar la cámara.'
        : 'Gira la cámara con Q y E para ver las fachadas.',
    ],
    ['bolt', 'Recoge las pulseras turquesa para subir de nivel y elige una de tres mejoras.'],
    [
      'map',
      (touch ? 'Toca el radar' : 'Abre el mapa con M') +
        '. Sigue la línea amarilla. Pisa las estrellas para curarte y subir de nivel.',
    ],
  ]
  show(
    'how',
    'Cómo jugar',
    '<strong>Capítulo 1 · De El Campanar a El Corb</strong><div class="instructions">' +
      tips.map(([id, text]) => '<p>' + icon(id) + text + '</p>').join('') +
      '</div>' +
      btn('go', 'Jugar capítulo 1', 'play'),
  )
  $('go').onclick = () => story()
  $('panel').insertAdjacentHTML('beforeend', btn('horde', 'Conoce a la horda', 'skull', true))
  $('horde').onclick = bestiary
  $('panel').insertAdjacentHTML('beforeend', btn('performanceTest', 'Medir rendimiento', 'pulse', true))
  $('performanceTest').onclick = () => {
    menu()
    offerTest(startBenchmark)
  }
}
function bestiary() {
  const cast = [
    ['fiber', 'Fiber', 'Vienen en grupo. Júntalos en un callejón y usa el megáfono.'],
    ['roto', 'Rototomero', 'Cuando veas el círculo rosa, sal antes de que suene el bajo.'],
    ['corb', 'Padre de El Corb', 'Lanza jarras a distancia. Esquiva hacia un lado.'],
    ['tren', 'Padre del Tren de la Costa', 'Carga en línea recta. Espera al aviso y apártate.'],
    ['boss', 'El Revisor', 'Llega a los 2 min 15 s. Sus cargas son más peligrosas.'],
  ]
  show(
    'bestiary',
    'La horda',
    '<div class="cast">' +
      cast
        .map(
          ([id, name, tip]) =>
            '<div><canvas id="art-' +
            id +
            '" width="144" height="132"></canvas><p><strong>' +
            name +
            '</strong>' +
            tip +
            '</p></div>',
        )
        .join('') +
      '</div>' +
      btn('go', 'Supervivencia · 3 min', 'play'),
  )
  for (const [id] of cast)
    $('art-' + id)
      .getContext('2d')
      .drawImage(look.album.sprites[id], 0, 0, 144, 132)
  $('go').onclick = startGame
}
function resume() {
  show('playing')
  prevTime = performance.now()
}
function pause() {
  if (view !== 'playing') return
  show(
    'paused',
    'Pausa',
    '<p>' +
      (game.phase ? game.goal : game.waves[game.wave][1]) +
      (game.duration < Infinity ? ' · ' + clock(game.t) + ' / ' + clock(game.duration) : '') +
      '</p>' +
      (game.phase ? '<small>' + game.weapon.weapon + ' · ' + game.weapon.aim + '</small>' : '') +
      btn('resume', 'Continuar', 'play') +
      btn('inspect', 'Ver mapa', 'map', true) +
      btn('assist', 'Apuntado · ' + (stats.assist ? 'Asistido' : 'Manual'), 'horn', true) +
      btn('light', 'Modo ligero · ' + (stats.light ? 'Sí' : 'No'), 'bolt', true) +
      btn('measure', 'Medir tirones · 30 s', 'pulse', true) +
      btn('abandon', 'Salir al menú', 'exit', true),
  )
  if (recording) finishRecording()
  $('measure').onclick = () => {
    startRecording(false)
    $('recording').hidden = false
    $('recording').textContent = 'Midiendo · 30 s'
    resume()
  }
  $('resume').onclick = resume
  $('inspect').onclick = map
  $('light').setAttribute('aria-pressed', String(stats.light))
  $('light').onclick = () => {
    stats.light = world.light = !stats.light
    world.rig.quality.reset(stats.light)
    save()
    world.resize()
    paint()
    $('light').setAttribute('aria-pressed', String(stats.light))
    $('light').innerHTML = icon('bolt') + 'Modo ligero · ' + (stats.light ? 'Sí' : 'No')
  }
  $('assist').onclick = () => {
    stats.assist = !stats.assist
    save()
    $('assist').innerHTML = icon('horn') + 'Apuntado · ' + (stats.assist ? 'Asistido' : 'Manual')
  }
  $('abandon').onclick = () => {
    const from = game instanceof Practice && game.hero.look
    menu()
    if (from) selectCrew(from)
  }
}
function map() {
  if (view === 'map') return resume()
  if (!['playing', 'paused'].includes(view)) return
  const destinations = game.phase ? [] : [...game.sites, stationStop]
  const stops = destinations
    .map((s, i) =>
      s.used
        ? ''
        : '<button class="' +
          (s.landmark ? 'landmark' : 'stop') +
          '" id="stop' +
          i +
          '" aria-label="Ruta a ' +
          s.name +
          '" title="' +
          s.name +
          '" style="left:' +
          (100 * (s.x - west)) / (east - west) +
          '%;top:' +
          (100 * (s.z - north)) / (south - north) +
          '%"></button>',
    )
    .join('')
  const tip = game.phase
    ? game.goal + ' · La línea amarilla marca la ruta del rescate.'
    : game.sites.every((s) => s.used)
      ? '¡Has visitado las cuatro paradas!'
      : 'Marca una parada o la estación azul. Desliza el plano para explorar.'
  show(
    'map',
    'Benicàssim',
    '<div id="atlasScroll"><div id="atlasBox"><canvas id="atlas" width="' +
      (east - west) * 2 +
      '" height="' +
      (south - north) * 2 +
      '" aria-label="Mapa del casco urbano"></canvas>' +
      stops +
      '</div></div><p>Turquesa · Tú &nbsp; Amarillo · Parada &nbsp; Rojo · Zombis</p><p>' +
      tip +
      '</p>',
    'map',
  )
  drawMap($('atlas'), game, true)
  const frame = $('atlasScroll'),
    sheet = $('atlasBox')
  frame.scrollLeft = (sheet.clientWidth * (game.hero.x - west)) / (east - west) - frame.clientWidth / 2
  frame.scrollTop = (sheet.clientHeight * (game.hero.z - north)) / (south - north) - frame.clientHeight / 2
  destinations.forEach((s, i) => {
    if (!s.used)
      $('stop' + i).onclick = () => {
        game.guideTo(s)
        updateAt = 0
        resume()
      }
  })
}
function back() {
  if (view === 'benchmark') return stopBenchmark()
  if (view === 'story') return plaza ? menu() : finishScene()
  if (view === 'tour') return menu()
  if (view === 'playing') return pause()
  if (['paused', 'map'].includes(view)) return resume()
  if (view === 'bestiary') return $('how').click()
  if (['how', 'crew', 'credits', 'won', 'lost'].includes(view)) menu()
}
$('pause').onclick = pause
$('zone').onclick = () => {
  if (view === 'playing') world.rotate(1)
}
$('mapKey').onclick = $('radar').onclick = map
function upgrade() {
  const buttons = game.choices.map((key, i) => {
    const [label, glyph, body] = game.upgrades[key]
    return (
      '<button class="choice" data-choice="' +
      i +
      '"><span class="tag">' +
      (i + 1) +
      ' · Nv. ' +
      (1 + game.ranks[key]) +
      '</span>' +
      icon(glyph) +
      '<b>' +
      label +
      '</b><span>' +
      body +
      '</span></button>'
    )
  })
  show(
    'upgrade',
    '¡Nivel ' + game.level + '! Elige una mejora',
    '<div id="choices">' + buttons.join('') + '</div>',
    'upgrade',
  )
  // The card opens under the fingers in the middle of a fight. Give it a moment.
  const shown = performance.now()
  for (const el of document.querySelectorAll('.choice'))
    el.onclick = () => {
      if (performance.now() - shown < 300) return
      game.choose(Number(el.dataset.choice))
      resume()
    }
}
function end() {
  if (game instanceof Rehearsal) {
    show(
      game.state,
      game.state === 'won' ? '¡Ensayo conseguido!' : 'Fin del ensayo',
      '<p>El Corb · ' +
        clock(game.t) +
        ' · ' +
        game.kills +
        ' bajas</p><p>El ensayo no cuenta para los récords ni los desbloqueos.</p>' +
        btn('retry', 'Repetir ensayo', 'retry') +
        btn('home', 'Menú', 'exit', true),
      'result',
    )
    $('retry').onclick = rehearse
    $('home').onclick = menu
    return
  }
  // After going back to the concert, the first zombies were already counted.
  stats.total += game.kills - (game.counted ?? 0)
  stats.best = Math.max(stats.best, game.kills)
  if (game.phase) return chapterResult()
  save()
  const rank = stamp(stats.total)
  const unlock =
    rank === 5 ? 'Bonificación máxima' : 50 - (stats.total % 50) + ' bajas para ganar 5 de vida inicial'
  show(
    game.state,
    game.state === 'won' ? '¡Ha amanecido!' : 'Te han pillado',
    '<span class="eyebrow">' +
      clock(game.t) +
      ' · ' +
      game.kills +
      ' bajas · Nivel ' +
      game.level +
      '</span><p>Récord de bajas · ' +
      stats.best +
      '</p><p>Vida inicial · ' +
      (100 + rank * 5) +
      '</p><small>' +
      unlock +
      '</small>' +
      btn('retry', 'Otra partida', 'retry') +
      btn('home', 'Menú', 'exit', true),
  )
  $('retry').onclick = startGame
  $('home').onclick = menu
}

function zone(p) {
  let nearest = Infinity,
    label = 'Benicàssim'
  for (const { name, kind, p: path } of city.roads) {
    if (!name || name === 'Benicàssim' || name === 'Passeig' || kind === 'path') continue
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [u, v] = path[i],
        a = u - x,
        b = v - z
      const t = Math.max(0, Math.min(1, ((p.x - x) * a + (p.z - z) * b) / (a * a + b * b || 1)))
      const d = (x + a * t - p.x) ** 2 + (z + b * t - p.z) ** 2
      if (d < nearest) {
        nearest = d
        label = name
      }
    }
  }
  if (p.x > -929 && p.x < -909 && p.z > -268 && p.z < -232) return 'Plaça de la Constitució'
  return label
}
function paint() {
  look.drawGame(world, game)
  if (game.state !== 'intro') aim.draw(world, game, stats.assist)
  else aim.clear()
  const gauge = game.gauge
  if (gauge) {
    $('gauge').style.width = 100 * gauge.value + '%'
    if ($('armState').textContent !== gauge.text) $('armState').textContent = gauge.text
  }
  $('arm').hidden = !gauge
  if (game.t >= updateAt) {
    updateAt = game.t + 0.1
    drawMap($('minimap'), game)
    $('street').textContent =
      game.phase && distance(game.hero, campanar) < 9
        ? 'El Campanar'
        : game.phase && distance(game.hero, corb) < 18
          ? 'El Corb'
          : zone(game.hero)
    if (game.phase)
      $('objective').textContent = game.goal + (game.route.length ? ' · ' + game.remaining + ' m' : '')
    if (game.phase) $('objective').style.setProperty('--done', 100 * game.progress + '%')
    $('timer').textContent =
      game.duration === Infinity ? '∞' : clock(game.phase ? Math.ceil(game.duration - game.t) : game.t)
    $('ko').textContent = game.kills
    $('hp').textContent = game.hero.hp
    $('health').style.width = (100 * game.hero.hp) / game.maxHealth + '%'
    $('level').textContent = 'NV. ' + game.level
    $('xp').style.width = (100 * game.xp) / game.need + '%'
    $('message').classList.toggle('onStage', game.phase === 'concert')
    $('message').textContent = game.messageEnd > game.t ? game.message : ''
    $('dash').style.setProperty(
      '--charge',
      100 * (1 - Math.max(0, game.nextDash - game.t) / game.dashCD) + '%',
    )
  }
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || $('performancePanel').open) return
  if (view === 'benchmark') {
    if (e.code === 'Escape') stopBenchmark()
    return
  }
  const code = e.code
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code) && view === 'playing')
    e.preventDefault()
  if (e.repeat) return
  if (code === 'KeyV') $('sound').click()
  if (code === 'KeyF') $('full').click()
  if (code === 'Escape' || code === 'KeyP') {
    back()
    return
  }
  if (plaza?.canPlay && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown'].includes(code)) {
    e.preventDefault()
    finishScene()
  }
  if (view === 'story') {
    if (['Enter', 'Space'].includes(code) && document.activeElement?.tagName === 'BUTTON') return
    if (['Enter', 'Space', 'ArrowRight', 'ArrowLeft'].includes(code)) {
      e.preventDefault()
      if (code === 'ArrowLeft') previousLine()
      else nextLine()
    }
    return
  }
  if (view === 'tour') {
    if (code === 'ArrowLeft') visit(visiting - 1)
    if (code === 'ArrowRight') visit(visiting + 1)
    return
  }
  if (code === 'KeyM') {
    map()
    return
  }
  if (view === 'map' && /^Digit[12345]$/.test(code)) $('stop' + (Number(e.key) - 1))?.click()
  if (view === 'menu' && code === 'Enter' && document.activeElement === document.body) {
    story()
    return
  }
  if (view === 'upgrade' && /^Digit[123]$/.test(code)) {
    document.querySelector('[data-choice="' + (Number(e.key) - 1) + '"]')?.click()
  }
  if (view !== 'playing') return
  if (code === 'KeyQ' || code === 'KeyE') world.rotate(code === 'KeyQ' ? -1 : 1)
  if (code === 'Space') dash = true
  if (code === 'KeyJ') aim.key = true
  if (code === 'KeyN' && !$('nextArm').hidden) $('nextArm').click()
  keys.add(code)
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (e.code === 'KeyJ') aim.key = false
})
window.addEventListener('blur', () => {
  resetInput()
  pause()
})
document.addEventListener('visibilitychange', () => {
  if (trial) {
    if (document.hidden) {
      recording.cut()
      recording.frames.length = trial.first
    } else runPass(trial.index)
    return
  }
  if (document.hidden) pause()
  if (plaza) {
    prevTime = performance.now()
    syncAudio()
  }
})
window.addEventListener('resize', () => {
  if (trial) {
    if (innerWidth !== world.w || innerHeight !== world.h) {
      recording.finish()
      world.resize()
      startBenchmark()
    }
    return
  }
  recording?.cut()
  world.rig.quality.cut()
  if (view === 'tour') {
    world.resize()
    world.visit(tour[visiting])
  }
  if (!game && view !== 'tour') world.resize()
  if (game && world) {
    world.resize()
    if (plaza) {
      plazaView.measure()
      plazaView.draw()
    } else paint()
  }
})
$('dash').onpointerdown = (e) => {
  e.preventDefault()
  dash = true
}
$('overlay').onpointerdown = (e) => {
  if (plaza?.canPlay) finishScene()
  if (view !== 'playing') return
  if (e.pointerType === 'mouse') {
    point(e)
    if (e.button === 0) aim.held = true
    if (e.button === 2) dash = true
    return
  }
  // Left thumb walks, right thumb aims. With the game aiming, both walk.
  aim.mouse = null
  const right = !stats.assist && e.clientX > innerWidth / 2
  if (right ? aim.stick : joy) return
  $('overlay').setPointerCapture(e.pointerId)
  const thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, u: 0, v: 0 }
  if (right) aim.stick = thumb
  else joy = thumb
  const stick = $(right ? 'sight' : 'stick')
  stick.style.left = thumb.x + 'px'
  stick.style.top = thumb.y + 'px'
  stick.firstElementChild.style.transform = 'none'
  stick.hidden = false
}
$('overlay').onpointermove = (e) => {
  const thumb = [joy, aim.stick].find((t) => t?.id === e.pointerId)
  if (!thumb) return
  const dx = e.clientX - thumb.x,
    dy = e.clientY - thumb.y,
    r = Math.max(thumb === joy ? 37 : 62, Math.hypot(dx, dy))
  thumb.u = dx / r
  thumb.v = dy / r
  $(thumb === joy ? 'stick' : 'sight').firstElementChild.style.transform =
    'translate(' + thumb.u * 35 + 'px,' + thumb.v * 35 + 'px)'
}
$('overlay').onlostpointercapture = (e) => {
  if (e.pointerId === joy?.id) {
    joy = null
    $('stick').hidden = true
  }
  if (e.pointerId === aim.stick?.id) {
    aim.stick = null
    $('sight').hidden = true
  }
}
function point(e) {
  aim.mouse = { x: e.clientX, y: e.clientY }
  aim.held = view === 'playing' && !!(e.buttons & 1)
}
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') point(e)
})
window.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse' && e.button === 0) aim.held = false
})
$('overlay').oncontextmenu = (e) => e.preventDefault()
// The stage of the tour, moved up to clear the dialogue at the bottom.
const concertView = tour.find((s) => s.id === 'concierto')
const wideStage = { ...concertView, y: 1.1, height: 14.4 }
const tallStage = { ...concertView, y: 0 }
function concertStop() {
  return world.w > world.h ? wideStage : tallStage
}
const pressed = (a, b) => Number(keys.has(a) || keys.has(b))
// Diagnostics are opt-in. The only output is a report on this device.
let recording, trial, measurementInfo
const sceneNames = {
  terrace: 'Campanar',
  street: 'Calle',
  concert: 'El Corb',
  boss: 'Revisor',
  rescue: 'Rescate',
  practice: 'Práctica',
}
function startRecording(automatic) {
  recording = new Recording(world.renderer.getContext())
  const mode = automatic
    ? 'Automática'
    : [
        'Partida',
        game.hero.look ?? 'supervivencia',
        stats.assist ? 'asistido' : 'manual',
        stats.audio ? 'con audio' : 'sin audio',
      ].join(' · ')
  measurementInfo = mode + ' · ' + deviceInfo()
}
function finishRecording() {
  const active = recording
  recording = null
  $('recording').hidden = true
  // The renderer can still have a final GL pass pending in this task.
  queueMicrotask(() => showReport(measurementInfo, active.finish(), false))
}
function runPass(index) {
  const replay = new Replay(passes[index])
  const label = index + 1 + '/' + passes.length + ' · ' + replay.pass.stage + ' · ' + replay.pass.profile.name
  trial = { index, replay, first: recording.frames.length, label }
  game = replay.game
  world.rig.testProfile = replay.pass.profile
  updateAt = 0
  dressArm()
  if (index === 0) {
    // Keep the existing picture. Loading the street or compiling shaders
    // before the reference can keep the GPU busy for the whole measurement.
    trial.idle = []
    $('passName').textContent = 'Navegador en reposo'
  } else {
    $('passName').textContent = label
    paint()
  }
}
function startBenchmark() {
  world.orient(terraceAngle)
  startRecording(true)
  runPass(0)
  show('benchmark')
  $('testHUD').hidden = false
  $('passTime').textContent = '31 s'
  $('passProgress').style.width = '0%'
}
function stopBenchmark(completed = false) {
  const idle = recording.idle
  const rows = recording.finish()
  trial = recording = null
  world.rig.testProfile = null
  $('testHUD').hidden = true
  menu()
  if (completed) showReport(measurementInfo, rows, true, idle)
}
function testFrame(now) {
  if (document.hidden) return
  const { index, replay } = trial
  const length = warmup + sampleTime
  trial.start ??= now
  let elapsed = now - trial.start
  if (trial.idle) {
    // Give the dialog time to close, then measure a full 800 ms in the foreground.
    if (elapsed < 200) return
    trial.idle.push(now)
    if (now - trial.idle[0] < 800) return
    recording.idle = idleRate(trial.idle)
    trial.idle = null
    $('passName').textContent = trial.label
    world.resize()
    paint()
    trial.start = null
    return
  }
  recording.tick(now)
  if (elapsed >= warmup) {
    // Slow first frames and shader compilation must not shorten the sample.
    trial.measuring ??= now
    elapsed = warmup + (now - trial.measuring)
    if (elapsed >= length) {
      if (index + 1 === passes.length) stopBenchmark(true)
      else runPass(index + 1)
      return
    }
    recording.start(now, replay.pass.stage, replay.pass.profile.name)
  }
  replay.advance(elapsed)
  recording.drawing()
  paint()
  recording.painted(world, game)
  const progress = (index + Math.min(1, elapsed / length)) / passes.length
  const pct = Math.floor(progress * 100)
  if (pct !== trial.pct) {
    trial.pct = pct
    $('passTime').textContent = Math.ceil(((1 - progress) * length * passes.length) / 1000) + ' s'
    $('passProgress').style.width = pct + '%'
  }
}
$('stopTest').onclick = () => stopBenchmark()
function sampleTouch(e) {
  if (recording && view === 'playing' && e.pointerType === 'touch') {
    recording.input ??= e.timeStamp > 1e12 ? e.timeStamp - performance.timeOrigin : e.timeStamp
  }
}
window.addEventListener('pointerdown', sampleTouch, { passive: true })
window.addEventListener('pointermove', sampleTouch, { passive: true })

function loop(now) {
  if (view === 'benchmark') testFrame(now)
  else if (view === 'story' && plaza && !document.hidden) {
    plaza.step(Math.max(0, Math.min(0.2, (now - prevTime) / 1000)))
    syncPlaza()
    if (plaza) {
      plazaView.draw()
      $('advance').style.setProperty('--elapsed', (plaza.auto ? 100 * plaza.progress : 0) + '%')
    }
  } else if (view === 'story' && !plaza && !document.hidden) {
    look.drawConcert(world, concertStop(), now / 1000, game.hero.look)
  } else if (view === 'tour' && tour[visiting] === concertView && !document.hidden) {
    look.drawConcert(world, concertView, now / 1000)
  } else if (!$('menu').hidden && !document.hidden) {
    // Leave one still menu frame behind the test dialog while reading results.
    if (!$('performancePanel').open || world.stop?.id !== 'title' || world.lastX == null)
      look.drawMenu(world, now / 1000, stats.selected)
  } else if (view === 'playing') {
    world.rig.quality.sample(now - prevTime)
    if (recording) {
      recording.tick(now)
      recording.start(now, sceneNames[game.phase] ?? 'Supervivencia', world.rig.profile.name)
      const remaining = Math.ceil((30000 - recording.elapsed) / 1000)
      const label = 'Midiendo · ' + Math.max(0, remaining) + ' s'
      if ($('recording').textContent !== label) $('recording').textContent = label
    }
    const [dx, dz] = worldVector(
      pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft') + (joy?.u || 0),
      pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp') + (joy?.v || 0),
    )
    const hands = stats.assist ? null : aim.read(world, game)
    const before = game.t
    let remain = Math.min(0.12, (now - prevTime) / 1000)
    while (remain > 0) {
      const step = Math.min(1 / 60, remain)
      game.step(step, dx, dz, dash, hands)
      dash = false
      remain -= step
    }
    soundEffects(before)
    recording?.drawing()
    paint()
    recording?.painted(world, game)
    if (game.state === 'scene') story(true)
    if (game.state === 'upgrade') upgrade()
    if (game.state === 'won' || game.state === 'lost') {
      end()
      if (recording) finishRecording()
    } else if (recording?.elapsed >= 30000) pause()
  }
  prevTime = now
  requestAnimationFrame(loop)
}
look.album = look.booth()
document.documentElement.style.setProperty('--faces', 'url(' + look.album.faces + ')')
$('minimap').width = $('minimap').height = look.mini
for (const i of document.querySelectorAll('[data-icon]')) i.innerHTML = icon(i.dataset.icon)
menu()
document.fonts.ready.then(() => {
  plazaView?.measure()
  // Painted signs and labels need the fonts of the look.
  world.lastX = null
})
function directVisit() {
  const index = tour.findIndex((stop) => location.hash === '#' + stop.id)
  if (index >= 0 && !game) visit(index)
}
window.addEventListener('hashchange', directVisit)
if (location.hash) document.fonts.ready.then(directVisit)
else if (new URLSearchParams(location.search).get('medir') === '1') offerTest(startBenchmark)
requestAnimationFrame(loop)
