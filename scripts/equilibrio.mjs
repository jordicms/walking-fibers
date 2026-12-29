// How hard is it? node scripts/equilibrio.mjs [weapons, by commas] [runs]
import { ids } from '../src/crew.js'
import { play } from '../test/player.mjs'

const list = process.argv[2]?.split(',') ?? ids,
  runs = Number(process.argv[3] ?? 8)
for (const id of list) {
  const cells = ['torpe', 'normal', 'fino', 'asistido'].map((kind) => {
    const ends = Array.from({ length: runs }, (_, i) => play(id, i + 1, kind).g)
    const won = ends.filter((g) => g.state === 'won')
    const mean = (key) => Math.round(won.reduce((sum, g) => sum + g[key], 0) / won.length)
    return (
      kind +
      ' ' +
      won.length +
      '/' +
      runs +
      (won.length ? ' · ' + mean('t') + ' s · ' + mean('kills') + ' bajas' : '')
    )
  })
  console.log(id.padEnd(7), cells.join('  |  '))
}
