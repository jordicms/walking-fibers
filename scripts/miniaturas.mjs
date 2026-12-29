// Photographs the town once per look, for the gallery and the README: node scripts/miniaturas.mjs [look…]
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { once } from 'node:events'
import { chromium } from 'playwright-core'
import { serve } from './serve.mjs'

const executablePath = [
  process.env.CHROME_PATH,
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((s) => s && existsSync(s))
const all =
  'comic maqueta pixel moderno oleo trencadis lana averno aventura ciber olimpo tinta deriva neon'.split(' ')
const looks = process.argv.length > 2 ? process.argv.slice(2) : all
await mkdir('art/looks', { recursive: true })
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
const server = serve(0, '127.0.0.1')
await once(server, 'listening')
await Promise.all(
  looks.map(async (look) => {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
    await page.goto('http://127.0.0.1:' + server.address().port + '/walking-fibers/#' + look)
    await page.waitForTimeout(1500)
    await page.click('#classic')
    await page.addStyleTag({ content: '#hud{visibility:hidden}' })
    await page.waitForTimeout(6000)
    const shot = (await page.screenshot()).toString('base64')
    for (const [w, h, q, file] of [
      [300, 169, 0.72, 'art/looks/' + look + '.jpg'],
      [960, 540, 0.8, 'docs/looks/' + look + '.jpg'],
    ]) {
      const small = await page.evaluate(
        async ([data, w, h, q]) => {
          const img = new Image()
          img.src = 'data:image/png;base64,' + data
          await img.decode()
          const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
          c.getContext('2d').drawImage(img, 0, 0, w, h)
          return c.toDataURL('image/jpeg', q).split(',')[1]
        },
        [shot, w, h, q],
      )
      await mkdir(file.replace(/\/[^/]+$/, ''), { recursive: true })
      await writeFile(file, Buffer.from(small, 'base64'))
    }
    await page.close()
  }),
)
await browser.close()
server.close()
