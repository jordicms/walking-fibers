import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { serve } from './serve.mjs'

const executablePath = [
  process.env.CHROME_PATH,
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((s) => s && existsSync(s))
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
const server = serve(0, '127.0.0.1')
await once(server, 'listening')
const errors = []
async function setup(options) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(18000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    // Chrome says this when a card opens under the finger of the test. The game listens to no touch events.
    if (msg.text().startsWith('Ignored attempt to cancel a touchstart')) return
    if (msg.type() === 'error') errors.push(msg.text())
  })
  return page
}
async function view(page, name) {
  await page.waitForSelector('body[data-view="' + name + '"]')
}
async function clearSquare(page) {
  await page.click('#start')
  await view(page, 'story')
  if ((await page.getAttribute('#auto', 'aria-pressed')) === 'true') await page.click('#auto')
  await page.evaluate(() => {
    for (let i = 0; i < 10; i++) document.querySelector('#advance').click()
  })
  await page.waitForSelector('#story.ready')
  assert.match(await page.textContent('#talking'), /Se han ido todos/)
  assert.equal(await page.textContent('#skipLabel'), 'Jugar ya')
}
async function run() {
  const page = await setup({ viewport: { width: 1280, height: 720 } })
  await page.goto('http://127.0.0.1:' + server.address().port + '/walking-fibers/')
  await view(page, 'menu')
  await page.click('#walk')
  await view(page, 'tour')
  assert.equal(await page.textContent('#tourName'), 'Teatre Municipal')
  await page.click('#next')
  assert.ok(page.url().endsWith('#mural'))
  await page.reload()
  await view(page, 'tour')
  assert.match(await page.textContent('#tourName'), /mural/)
  await page.keyboard.press('ArrowLeft')
  await page.click('#previous')
  assert.ok(page.url().endsWith('#estacio'))
  await page.click('#startHere')
  await view(page, 'playing')
  assert.match(await page.textContent('#zone'), /Mediterrània/)
  await page.keyboard.press('e')
  await page.keyboard.press('q')
  await page.click('#zone')
  await page.keyboard.press('Escape')
  await page.click('#abandon')
  await view(page, 'menu')
  assert.ok(!page.url().includes('#'))
  await page.click('#how')
  await page.click('#horde')
  await view(page, 'bestiary')
  assert.equal(await page.locator('.cast canvas').count(), 5)
  await page.click('#go')
  await view(page, 'playing')
  assert.ok(await page.evaluate(() => !!document.getElementById('city').getContext('webgl2')))
  await page.keyboard.press('m')
  await view(page, 'map')
  assert.equal(await page.locator('.stop').count(), 4)
  await page.click('#stop4')
  await view(page, 'playing')
  await page.waitForSelector('#message:text-matches("Estació")')
  await page.keyboard.press('m')
  await page.click('#stop2')
  await view(page, 'playing')
  await page.waitForSelector('#message:text-matches("El Corb")')
  await page.keyboard.press('Space')
  await page.waitForFunction(
    () => parseFloat(document.getElementById('dash').style.getPropertyValue('--charge')) < 100,
  )
  await page.keyboard.press('Escape')
  await view(page, 'paused')
  await page.click('#sound')
  assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'false')
  await page.click('#resume')
  // The megaphone only shouts where the mouse points, and while the button is down.
  await page.mouse.move(760, 330)
  await page.mouse.down()
  for (let i = 0; i < 90 && Number(await page.textContent('#ko')) === 0; i++) {
    if ((await page.getAttribute('body', 'data-view')) === 'upgrade') await page.keyboard.press('Digit1')
    await page.mouse.move(640 + 200 * Math.cos(i), 330 + 150 * Math.sin(i))
    await page.mouse.down()
    await page.waitForTimeout(250)
  }
  assert.ok(Number(await page.textContent('#ko')) > 0)
  await page.mouse.up()
  await page.keyboard.press('p')
  await page.click('#abandon')
  await page.click('#roster')
  await view(page, 'crew')
  assert.equal(await page.locator('#grid .locked').count(), 8)
  await page.click('[data-hero="nico"]')
  assert.match(await page.textContent('.condition'), /barca/)
  assert.equal(await page.locator('#pick').count(), 0)
  // Any weapon can be tried, even the locked ones.
  await page.click('#try')
  await view(page, 'playing')
  assert.equal(await page.textContent('#timer'), '∞')
  assert.equal(await page.textContent('#armState'), 'Arpón')
  assert.match(await page.textContent('#objective'), /fila/)
  await page.click('#nextArm')
  await page.waitForFunction(() => /piezas/.test(document.getElementById('armState').textContent))
  await page.mouse.move(900, 300)
  await page.mouse.down()
  await page.waitForFunction(() => /^[1-6]/.test(document.getElementById('armState').textContent))
  await page.mouse.up()
  await page.keyboard.press('Escape')
  await page.click('#assist')
  assert.match(await page.textContent('#assist'), /Asistido/)
  await page.click('#assist')
  assert.match(await page.textContent('#assist'), /Manual/)
  await page.click('#abandon')
  await view(page, 'crew')
  await page.click('[data-hero="tu"]')
  await page.click('#pick')
  await page.click('#start')
  await view(page, 'story')
  assert.ok(await page.isVisible('#city'))
  assert.ok(await page.isVisible('#overlay'))
  assert.ok(await page.isHidden('#panelArt'))
  assert.ok(await page.isHidden('#hud'))
  assert.match(await page.textContent('#talking'), /tercios/)
  assert.equal(await page.getAttribute('#auto', 'aria-pressed'), 'true')
  await page.click('#auto')
  assert.equal(await page.getAttribute('#auto', 'aria-pressed'), 'false')
  await page.keyboard.press('ArrowRight')
  assert.match(await page.textContent('#talking'), /Torresport/)
  await page.click('#advance')
  assert.equal(await page.getAttribute('#story', 'data-scene'), 'panic')
  await page.click('#prevLine')
  assert.match(await page.textContent('#talking'), /Torresport/)
  // Advance rapidly, then let the actual camera return to the same map.
  await page.evaluate(() => {
    window.terraceCanvas = document.querySelector('#city')
    for (let i = 0; i < 10; i++) document.querySelector('#advance').click()
  })
  assert.match(await page.textContent('#talking'), /línea amarilla/)
  await page.click('#advance')
  await view(page, 'playing')
  assert.ok(await page.evaluate(() => window.terraceCanvas === document.querySelector('#city')))
  assert.ok(await page.isVisible('#hud'))
  assert.equal(await page.textContent('#street'), 'El Campanar')
  assert.match(await page.textContent('#objective'), /terraza · \d+\/40/)
  await page.click('#mapKey')
  assert.equal(await page.locator('.stop').count(), 0)
  await page.keyboard.press('Escape')
  // Nobody is fighting back in this test: a slow computer may already have taken a bite or two.
  assert.ok(Number(await page.textContent('#hp')) > 50)
  await page.click('#pause')
  await page.click('#abandon')
  await clearSquare(page)
  await page.keyboard.down('d')
  await view(page, 'playing')
  await page.keyboard.up('d')
  assert.equal(await page.textContent('#street'), 'El Campanar')
  await page.goto('http://127.0.0.1:' + server.address().port + '/walking-fibers/?tour=1#concierto')
  await view(page, 'tour')
  assert.match(await page.textContent('#tourName'), /escenario/)
  await page.click('#next')
  assert.ok(await page.isHidden('#rehearse'))
  await page.click('#previous')
  await page.click('#rehearse')
  await view(page, 'story')
  assert.equal(await page.getAttribute('#story', 'data-scene'), 'corb')
  await page.click('#skip')
  await view(page, 'playing')
  assert.equal(await page.textContent('#street'), 'El Corb')
  assert.match(await page.textContent('#objective'), /Altavoces 0\/2/)
  assert.equal(await page.textContent('#level'), 'NV. 8')
  await page.close()
  console.log(
    'Escritorio · Ensayo en El Corb, La peña, diálogos en la plaza 3D, dispersión, El Campanar, Paseo 3D, enlaces directos, estación, giro, WebGL 2, ruta por subdirectorio, guía, impulso, pausa, audio y reinicio',
  )

  const phone = await setup({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    offline: true,
  })
  const requests = []
  phone.on('request', (req) => {
    if (req.url().startsWith('http')) requests.push(req.url())
  })
  // On a slow computer the player levels up between two taps. Pick a card, as anyone would.
  const pick = async () => {
    console.log('  (subida de nivel durante la prueba)')
    // The cards ignore the first instant, so that nobody chooses by accident.
    await phone.waitForTimeout(400)
    await phone.evaluate(() => document.querySelector('.choice')?.click())
  }
  await phone.addLocatorHandler(phone.locator('#panel.upgrade .choice').first(), pick)
  await phone.setContent(await readFile('dist/index.html', 'utf8'))
  await view(phone, 'menu')
  await phone.tap('#how')
  await phone.tap('#performanceTest')
  await phone.tap('#runTest')
  await view(phone, 'benchmark')
  await phone.tap('#stopTest')
  await view(phone, 'menu')
  assert.ok(await phone.isHidden('#testHUD'))
  await phone.tap('#walk')
  await view(phone, 'tour')
  await phone.tap('#next')
  assert.match(await phone.textContent('#tourName'), /mural/)
  for (let i = 0; i < 4; i++) await phone.tap('#next')
  await phone.tap('#rehearse')
  await view(phone, 'story')
  assert.equal(await phone.getAttribute('#story', 'data-scene'), 'corb')
  await phone.tap('#skip')
  await view(phone, 'playing')
  assert.match(await phone.textContent('#objective'), /Altavoces 0\/2/)
  await phone.tap('#pause')
  await phone.tap('#abandon')
  await phone.tap('#credits')
  await view(phone, 'credits')
  await phone.tap('#close')
  await phone.tap('#roster')
  await phone.tap('[data-hero="fede"]')
  assert.match(await phone.textContent('.condition'), /El Corb/)
  await phone.tap('#close')
  await phone.tap('#start')
  await view(phone, 'story')
  assert.ok(await phone.isVisible('#city'))
  assert.ok(await phone.isHidden('#hud'))
  await phone.tap('#talking')
  assert.match(await phone.textContent('#talking'), /Torresport/)
  await phone.setViewportSize({ width: 844, height: 390 })
  await phone.tap('#advance')
  assert.equal(await phone.getAttribute('#story', 'data-scene'), 'panic')
  const balloon = await phone.locator('#talking').boundingBox()
  assert.ok(
    balloon.x >= 0 && balloon.x + balloon.width <= 844 && balloon.y >= 40 && balloon.y + balloon.height < 310,
  )
  await phone.setViewportSize({ width: 390, height: 844 })
  await phone.tap('#skip')
  await view(phone, 'playing')
  assert.equal(await phone.textContent('#street'), 'El Campanar')
  await phone.tap('#pause')
  assert.equal(await phone.getAttribute('#light', 'aria-pressed'), 'true')
  await phone.tap('#abandon')
  await clearSquare(phone)
  const session = await phone.context().newCDPSession(phone)
  let down = false
  const touch = async (type, x, y) => {
    if (type === 'touchEnd' && !down) return
    down = type !== 'touchEnd'
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] })
  }
  await touch('touchStart', 90, 560)
  await touch('touchMove', 150, 580)
  await view(phone, 'playing')
  await phone.waitForSelector('#stick')
  await touch('touchEnd')
  await phone.tap('#pause')
  await phone.tap('#abandon')
  // The right thumb aims, unless the game does it. In the range nobody can fall meanwhile.
  await phone.tap('#roster')
  await phone.tap('#try')
  await view(phone, 'playing')
  // The controller has no aiming line. Only its heat bar appears when firing.
  const markedRows = () =>
    phone.$eval('#aim', (c) => {
      const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height)
      const first = data.findIndex((v, i) => i % 4 === 3 && v)
      if (first < 0) return 0
      const last = data.findLastIndex((v, i) => i % 4 === 3 && v)
      return 1 + Math.floor(last / (4 * c.width)) - Math.floor(first / (4 * c.width))
    })
  assert.equal(await markedRows(), 0)
  await phone.tap('#pause')
  await phone.tap('#measure')
  await phone.waitForSelector('#recording')
  await touch('touchStart', 300, 560)
  await touch('touchMove', 350, 540)
  await phone.waitForSelector('#sight')
  await phone.waitForFunction(() => parseFloat(document.getElementById('gauge').style.width) > 0)
  const heat = await markedRows()
  assert.ok(heat > 0 && heat <= 6)
  await touch('touchEnd')
  await phone.waitForSelector('#sight', { state: 'hidden' })
  // Two touches faster than a hand count as one gesture, and Chrome drops the click.
  await phone.waitForTimeout(400)
  await phone.tap('#pause')
  await view(phone, 'paused')
  await phone.waitForSelector('#copyReport')
  assert.match(await phone.inputValue('#rawReport'), /Práctica · .*FPS/s)
  await phone.tap('#closeTest')
  assert.ok(await phone.isHidden('#recording'))
  await phone.tap('#assist')
  assert.match(await phone.textContent('#assist'), /Asistido/)
  await phone.tap('#abandon')
  await phone.tap('#close')
  await phone.tap('#classic')
  await view(phone, 'playing')
  // A card lets go of the joystick, so take it again until the next street.
  for (let i = 0; i < 60 && (await phone.textContent('#street')) !== 'Carrer Bayer'; i++) {
    if ((await phone.getAttribute('body', 'data-view')) === 'upgrade') await pick()
    if (await phone.isHidden('#stick')) {
      await touch('touchEnd')
      await touch('touchStart', 90, 560)
      await touch('touchMove', 150, 580)
    }
    await phone.waitForTimeout(250)
  }
  assert.equal(await phone.textContent('#street'), 'Carrer Bayer')
  await touch('touchEnd')
  await phone.tap('#dash')
  await phone.tap('#radar')
  await view(phone, 'map')
  const mapBox = await phone.locator('#atlasScroll').boundingBox()
  const panY = mapBox.y + mapBox.height / 2
  await touch('touchStart', mapBox.x + 12, panY)
  for (let n = 1; n < 7; n++) await touch('touchMove', mapBox.x + 12 + n * 46, panY)
  await touch('touchEnd')
  await phone.waitForFunction(() => document.getElementById('atlasScroll').scrollLeft < 140)
  await phone.tap('#stop4')
  await view(phone, 'playing')
  await phone.waitForFunction(() => /Estació/.test(document.getElementById('message').textContent))
  await phone.tap('#zone')
  await phone.tap('#pause')
  await view(phone, 'paused')
  assert.equal(await phone.getAttribute('#light', 'aria-pressed'), 'true')
  await phone.tap('#light')
  assert.equal(await phone.getAttribute('#light', 'aria-pressed'), 'false')
  assert.equal(await phone.locator('#city').evaluate((el) => el.style.transform), 'none')
  await phone.tap('#light')
  assert.equal(await phone.getAttribute('#light', 'aria-pressed'), 'true')
  await phone.setViewportSize({ width: 844, height: 390 })
  await phone.tap('#resume')
  await view(phone, 'playing')
  assert.deepEqual(requests, [])
  assert.deepEqual(errors, [])
  console.log(
    'Móvil sin red · Ensayo en El Corb, Capítulo 1, supervivencia, Paseo 3D, giro, HTML autocontenido, joystick, movimiento hasta Bayer, mapa y rotación',
  )
  await phone.close()
}
try {
  await run()
} catch (error) {
  for (const page of browser.contexts().flatMap((c) => c.pages()))
    console.log('Pantalla al fallar · ' + (await page.getAttribute('body', 'data-view')))
  throw error
} finally {
  await browser.close()
  server.close()
}
