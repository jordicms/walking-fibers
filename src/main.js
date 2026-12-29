import { Game, clock, upgrades, waves, stamp } from './game.js'
import { World, worldVector } from './world.js'
import { drawGame, drawMap } from './comic.js'
import { icon } from './icons.js'
import track from '../art/festival.mp3'
import hit from '../art/onda.mp3'
import { sprite } from './actors.js'
import city from '../data/casco.json' with { type: 'json' }
import { tour, stationStop } from './tour.js'
import { west, north, east, south } from './navigation.js'
import { seeded } from './paving.js'

const $ = (id) => document.getElementById(id)
for (const i of document.querySelectorAll('[data-icon]')) i.innerHTML = icon(i.dataset.icon)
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
const stats = { total: 0, best: 0, audio: true, light: matchMedia('(pointer:coarse)').matches }
try {
  Object.assign(stats, JSON.parse(localStorage.getItem(saveKey) ?? '{}'))
} catch {}
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(stats))
  } catch {}
}
const music = new Audio(track)
music.loop = true
const cue = new Audio(hit)
cue.preservesPitch = false
function soundEffects(time) {
  if (!stats.audio) return
  const effect = game.fx.find(
    (f) =>
      f.at >= time &&
      ['damage', 'pulse', 'cone', 'trail'].includes(f.type) &&
      (f.type !== 'trail' || game.dashEnd - f.at > 0.21),
  )
  if (!effect) return
  cue.currentTime = 0
  cue.playbackRate = { damage: 0.56, pulse: 0.72, cone: 1, trail: 1.55 }[effect.type]
  cue.volume = effect.type === 'cone' ? 0.24 : 0.42
  cue.play().catch(() => {})
}
function syncAudio() {
  $('sound').innerHTML = icon(stats.audio ? 'sound' : 'mute')
  $('sound').setAttribute('aria-pressed', String(stats.audio))
  music.volume = view === 'playing' ? 0.28 : 0.12
  if (stats.audio && ['playing', 'upgrade'].includes(view)) music.play().catch(() => {})
  else music.pause()
  if (!stats.audio) cue.pause()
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

let game,
  world,
  view,
  prevTime = 0,
  updateAt = 0,
  joy,
  dash = false
const keys = new Set()
function resetInput() {
  keys.clear()
  joy = null
  dash = false
  $('stick').hidden = true
}
function show(next, title = '', content = '', style = '') {
  view = next
  document.body.dataset.view = view
  const walking = view === 'tour'
  $('menu').hidden = !!game || walking
  $('play').hidden = !game && !walking
  $('hud').hidden = walking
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
  world ??= new World($('city'), $('overlay'), stats.light)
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
function menu() {
  if (view === 'tour') {
    world.stop = null
    tourHash()
  }
  game = null
  music.currentTime = 0
  $('record').hidden = !stats.total
  $('record').innerHTML = icon('skull') + ' Récord · ' + stats.best + ' bajas'
  show('menu')
}
function startGame() {
  const origin = view === 'tour' ? tour[visiting].spawn : undefined
  if (origin) tourHash()
  game = new Game(stats.total, Math.random, origin)
  show('playing')
  world ??= new World($('city'), $('overlay'), stats.light)
  world.orient(origin ? tour[visiting].a : undefined)
  world.resize()
  updateAt = 0
  paint()
  prevTime = performance.now()
}
$('start').onclick = startGame
$('credits').onclick = () => {
  show(
    'credits',
    'Créditos',
    '<p>Walking Fibers · Benicàssim</p><p>Ciudad adaptada de <a href="https://github.com/jordicms/gtaksim" target="_blank" rel="noopener">Brisa</a> de jordicms, siguiendo el proceso de BeniDOOM.</p><p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap y colaboradores</a> · ODbL<br>Dirección General del Catastro · INSPIRE</p><small>Motor 3D Three.js · Anton, Bangers y Barlow · Portada con ImageGen y música original con Sound. Los personajes son ficticios.</small>',
  )
}
$('how').onclick = () => {
  const touch = matchMedia('(pointer:coarse)').matches
  const tips = [
    ['horn', 'El megáfono dispara solo al zombi más cercano. Busca grupos para acertar a varios.'],
    [
      'shoe',
      touch
        ? 'Arrastra para moverte. Toca la doble flecha para esquivar.'
        : 'Muévete con WASD o las flechas. Pulsa espacio para esquivar.',
    ],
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
        '. Las cuatro paradas amarillas dan vida y un nivel.',
    ],
  ]
  show(
    'how',
    'Cómo jugar',
    '<strong>Sobrevive 3 minutos en Benicàssim.</strong><div class="instructions">' +
      tips.map(([id, text]) => '<p>' + icon(id) + text + '</p>').join('') +
      '</div>' +
      btn('go', 'Jugar', 'play'),
  )
  $('go').onclick = startGame
  $('panel').insertAdjacentHTML('beforeend', btn('horde', 'Conoce a la horda', 'skull', true))
  $('horde').onclick = bestiary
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
      btn('go', 'Jugar', 'play'),
  )
  for (const [id] of cast)
    $('art-' + id)
      .getContext('2d')
      .drawImage(sprite(id, 0.25), 0, 0, 144, 132)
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
      waves[game.wave][1] +
      ' · ' +
      clock(game.t) +
      ' / 03:00</p>' +
      btn('resume', 'Continuar', 'play') +
      btn('inspect', 'Ver mapa', 'map', true) +
      btn('light', 'Modo ligero · ' + (stats.light ? 'Sí' : 'No'), 'bolt', true) +
      btn('abandon', 'Salir al menú', 'exit', true),
  )
  $('resume').onclick = resume
  $('inspect').onclick = map
  $('light').setAttribute('aria-pressed', String(stats.light))
  $('light').onclick = () => {
    stats.light = world.light = !stats.light
    save()
    world.resize()
    paint()
    $('light').setAttribute('aria-pressed', String(stats.light))
    $('light').innerHTML = icon('bolt') + 'Modo ligero · ' + (stats.light ? 'Sí' : 'No')
  }
  $('abandon').onclick = menu
}
function map() {
  if (view === 'map') return resume()
  if (!['playing', 'paused'].includes(view)) return
  const destinations = [...game.sites, stationStop]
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
  const tip = game.sites.every((s) => s.used)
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
  if (view === 'tour') return menu()
  if (view === 'playing') return pause()
  if (['paused', 'map'].includes(view)) return resume()
  if (view === 'bestiary') return $('how').click()
  if (['how', 'credits', 'won', 'lost'].includes(view)) menu()
}
$('pause').onclick = pause
$('zone').onclick = () => {
  if (view === 'playing') world.rotate(1)
}
$('mapKey').onclick = $('radar').onclick = map
function upgrade() {
  const buttons = game.choices.map((key, i) => {
    const [label, glyph, body] = upgrades[key]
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
  for (const el of document.querySelectorAll('.choice'))
    el.onclick = () => {
      game.choose(Number(el.dataset.choice))
      resume()
    }
}
function end() {
  stats.total += game.kills
  stats.best = Math.max(stats.best, game.kills)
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
  drawGame(world, game)
  if (game.t >= updateAt) {
    updateAt = game.t + 0.1
    drawMap($('minimap'), game)
    $('street').textContent = zone(game.hero)
    $('timer').textContent = clock(game.t)
    $('ko').textContent = game.kills
    $('hp').textContent = game.hero.hp
    $('health').style.width = (100 * game.hero.hp) / game.maxHealth + '%'
    $('level').textContent = 'NV. ' + game.level
    $('xp').style.width = (100 * game.xp) / game.need + '%'
    $('message').textContent = game.messageEnd > game.t ? game.message : ''
    $('dash').style.setProperty(
      '--charge',
      100 * (1 - Math.max(0, game.nextDash - game.t) / game.dashCD) + '%',
    )
  }
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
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
    startGame()
    return
  }
  if (view === 'upgrade' && /^Digit[123]$/.test(code)) {
    document.querySelector('[data-choice="' + (Number(e.key) - 1) + '"]')?.click()
  }
  if (view !== 'playing') return
  if (code === 'KeyQ' || code === 'KeyE') world.rotate(code === 'KeyQ' ? -1 : 1)
  if (code === 'Space') dash = true
  keys.add(code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  resetInput()
  pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.addEventListener('resize', () => {
  if (view === 'tour') {
    world.resize()
    world.visit(tour[visiting])
  }
  if (game && world) {
    world.resize()
    paint()
  }
})
$('dash').onpointerdown = (e) => {
  e.preventDefault()
  dash = true
}
$('overlay').onpointerdown = (e) => {
  if (joy || view !== 'playing') return
  $('overlay').setPointerCapture(e.pointerId)
  joy = { id: e.pointerId, x: e.clientX, y: e.clientY, u: 0, v: 0 }
  const stick = $('stick')
  stick.style.left = joy.x + 'px'
  stick.style.top = joy.y + 'px'
  stick.firstElementChild.style.transform = 'none'
  stick.hidden = false
}
$('overlay').onpointermove = (e) => {
  if (e.pointerId !== joy?.id) return
  const dx = e.clientX - joy.x,
    dy = e.clientY - joy.y,
    r = Math.max(37, Math.hypot(dx, dy))
  joy.u = dx / r
  joy.v = dy / r
  $('stick').firstElementChild.style.transform = 'translate(' + joy.u * 35 + 'px,' + joy.v * 35 + 'px)'
}
$('overlay').onlostpointercapture = (e) => {
  if (e.pointerId === joy?.id) {
    joy = null
    $('stick').hidden = true
  }
}
const pressed = (a, b) => Number(keys.has(a) || keys.has(b))
function loop(now) {
  if (view === 'playing') {
    const [dx, dz] = worldVector(
      pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft') + (joy?.u || 0),
      pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp') + (joy?.v || 0),
    )
    const before = game.t
    let remain = Math.min(0.12, (now - prevTime) / 1000)
    while (remain > 0) {
      const step = Math.min(1 / 60, remain)
      game.step(step, dx, dz, dash)
      dash = false
      remain -= step
    }
    soundEffects(before)
    paint()
    if (game.state === 'upgrade') upgrade()
    if (game.state === 'won' || game.state === 'lost') end()
  }
  prevTime = now
  requestAnimationFrame(loop)
}
menu()
function directVisit() {
  const index = tour.findIndex((stop) => location.hash === '#' + stop.id)
  if (index >= 0 && !game) visit(index)
}
window.addEventListener('hashchange', directVisit)
if (location.hash) document.fonts.ready.then(directVisit)
requestAnimationFrame(loop)
