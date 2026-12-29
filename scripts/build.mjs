import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
const args = { bundle: true, minify: true, write: false, target: 'es2022', legalComments: 'none' }
const css = await build({
  ...args,
  entryPoints: ['src/looks.css'],
  loader: { '.woff2': 'dataurl', '.webp': 'dataurl' },
})
const js = await build({
  ...args,
  entryPoints: ['src/main.js'],
  loader: { '.webp': 'dataurl', '.jpg': 'dataurl', '.mp3': 'dataurl', '.bin': 'binary' },
})
const licenses = await Promise.all(
  [
    'three',
    '@fontsource/anton',
    '@fontsource/bangers',
    '@fontsource/barlow',
    '@fontsource/barlow-condensed',
    '@fontsource/titan-one',
    '@fontsource/fredoka',
    '@fontsource/jersey-10',
    '@fontsource/jersey-15',
    '@fontsource/kaushan-script',
    '@fontsource/alegreya-sans',
    '@fontsource/elsie-swash-caps',
    '@fontsource/federo',
    '@fontsource/dynapuff',
    '@fontsource/grenze-gotisch',
    '@fontsource/almendra',
    '@fontsource/chakra-petch',
    '@fontsource/caesar-dressing',
    '@fontsource/knewave',
    '@fontsource/patrick-hand',
    '@fontsource/silkscreen',
    '@fontsource/press-start-2p',
  ].map(async (name) => name + '\n' + (await readFile('node_modules/' + name + '/LICENSE', 'utf8'))),
)
const source = await readFile('index.html', 'utf8')
const page =
  source
    .replace('/*STYLE*/', () => css.outputFiles[0].text)
    .replace('/*CODE*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script')) +
  '\n<!--\n' +
  licenses.join('\n\n').replaceAll('--', '—') +
  '\n-->\n'
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', page)
console.log('Walking Fibers · HTML portátil · ' + Math.round(Buffer.byteLength(page) / 1024) + ' KiB')
