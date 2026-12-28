import { pathToFileURL } from 'node:url'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
export function serve(port = Number(process.env.PORT ?? 3000), host = process.env.HOST ?? '0.0.0.0') {
  const app = createServer(async (req, res) => {
    const path = req.url.split('?')[0]
    if (!['/', '/index.html', '/walking-fibers/', '/walking-fibers/index.html'].includes(path)) {
      res.writeHead(404)
      res.end()
      return
    }
    try {
      const data = await readFile('dist/index.html')
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(data)
    } catch {
      res.writeHead(503)
      res.end('Ejecuta npm run build')
    }
  })
  return app.listen(port, host, () =>
    console.log('Walking Fibers · http://' + host + ':' + app.address().port),
  )
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) serve()
