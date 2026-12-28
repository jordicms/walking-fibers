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
    if (msg.type() === 'error') errors.push(msg.text())
  })
  return page
}
async function view(page, name) {
  await page.waitForSelector('body[data-view="' + name + '"]')
}
try {
  const page = await setup({ viewport: { width: 1280, height: 720 } })
  await page.goto('http://127.0.0.1:' + server.address().port + '/walking-fibers/')
  await view(page, 'menu')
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
  await page.waitForFunction(() => Number(document.getElementById('ko').textContent) > 0)
  await page.keyboard.press('p')
  await page.click('#abandon')
  await page.click('#start')
  await view(page, 'playing')
  assert.equal(await page.textContent('#hp'), '100')
  await page.close()
  console.log('Escritorio · WebGL 2, ruta por subdirectorio, guía, impulso, pausa, audio y reinicio')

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
  await phone.setContent(await readFile('dist/index.html', 'utf8'))
  await view(phone, 'menu')
  await phone.tap('#credits')
  await view(phone, 'credits')
  await phone.tap('#close')
  await phone.tap('#start')
  await view(phone, 'playing')
  const session = await phone.context().newCDPSession(phone)
  const touch = async (type, x, y) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] })
  await touch('touchStart', 90, 560)
  await touch('touchMove', 150, 580)
  await phone.waitForSelector('#stick')
  await phone.waitForFunction(() => document.getElementById('zone').textContent === 'Carrer Bayer')
  await touch('touchEnd')
  await phone.tap('#dash')
  await phone.tap('#radar')
  await view(phone, 'map')
  await phone.tap('#close')
  await phone.tap('#pause')
  await view(phone, 'paused')
  await phone.setViewportSize({ width: 844, height: 390 })
  await phone.tap('#resume')
  await view(phone, 'playing')
  assert.deepEqual(requests, [])
  assert.deepEqual(errors, [])
  console.log('Móvil sin red · HTML autocontenido, joystick, movimiento hasta Bayer, mapa y rotación')
} finally {
  await browser.close()
  server.close()
}
