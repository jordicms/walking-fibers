const round = (value) => Math.round(value * 10) / 10
const percentile = (sorted, p) => (sorted.length ? round(sorted[Math.ceil(sorted.length * p) - 1]) : null)

// requestAnimationFrame with the first picture held still. This is the rate
// offered to this page by the browser, not the physical refresh rate.
export function idleRate(timestamps) {
  if (timestamps.length < 8) return null
  const duration = timestamps.at(-1) - timestamps[0]
  return duration > 0 ? round(((timestamps.length - 1) * 1000) / duration) : null
}

// One sample represents the interval until the next animation frame. Keep the
// unclamped interval: the simulation limits its catch-up to 120 ms after a hitch.
export function summarize(frames) {
  const values = (key) =>
    frames
      .map((f) => f[key])
      .filter(Number.isFinite)
      .sort((a, b) => a - b)
  const intervals = values('dt')
  const n = intervals.length
  if (!n) return null
  const total = intervals.reduce((a, b) => a + b, 0)
  const worst = frames.reduce((a, b) => (a.dt >= b.dt ? a : b))
  const gpu = values('gpu'),
    touch = values('touch')
  return {
    frames: n,
    seconds: round(total / 1000),
    fps: round((n * 1000) / total),
    p50: percentile(intervals, 0.5),
    p95: percentile(intervals, 0.95),
    p99: percentile(intervals, 0.99),
    stalls: intervals.filter((ms) => ms > 50).length,
    max: round(worst.dt),
    worstAt: round(worst.time),
    worstLogic: worst.logic == null ? null : round(worst.logic),
    worstDraw: worst.draw == null ? null : round(worst.draw),
    logic: percentile(values('logic'), 0.95),
    draw: percentile(values('draw'), 0.95),
    gpu: percentile(gpu, 0.95),
    gpuCount: gpu.length,
    touch: percentile(touch, 0.95),
    touchCount: touch.length,
    enemies: values('enemies').at(-1),
    effects: values('effects').at(-1),
    resolution: [...new Set(frames.map((f) => f.resolution))].join('/'),
  }
}

// GPU timings are optional on mobile. Never wait for a result or force a GPU
// flush. Only one query can be outstanding, sampled at most ten times per second.
class GpuTimer {
  constructor(gl) {
    this.gl = gl
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
    this.next = 0
  }
  start(frame) {
    const { gl, ext } = this
    if (!ext || frame.at < this.next || gl.isContextLost()) return
    this.next = frame.at + 100
    if (this.query) {
      const available = gl.getQueryParameter(this.query, gl.QUERY_RESULT_AVAILABLE)
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        if (!available) return
        const ns = gl.getQueryParameter(this.query, gl.QUERY_RESULT)
        if (ns > 0) this.frame.gpu = ns / 1e6
      }
      this.dispose()
    }
    this.query = gl.createQuery()
    if (!this.query) return
    this.frame = frame
    gl.beginQuery(ext.TIME_ELAPSED_EXT, this.query)
    this.open = true
  }
  end() {
    if (!this.open) return
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT)
    this.open = false
  }
  dispose() {
    this.end()
    if (this.query) this.gl.deleteQuery(this.query)
    this.query = null
  }
}

export class Recording {
  frames = []
  elapsed = 0
  constructor(gl) {
    if (gl) this.timer = new GpuTimer(gl)
  }
  cut() {
    this.frame = null
    this.input = null
  }
  // Closing a segment on pause or visibility change excludes background time.
  tick(now) {
    const f = this.frame
    if (f && now > f.at) {
      f.dt = now - f.at
      this.elapsed += f.dt
      this.frames.push(f)
    }
    this.frame = null
  }
  start(at, stage, profile) {
    const begin = performance.now()
    const touch = this.input != null && this.input <= begin ? begin - this.input : null
    this.input = null
    this.frame = { at, begin, stage, profile, touch }
  }
  drawing() {
    const f = this.frame
    if (!f) return
    f.logic = performance.now() - f.begin
    this.timer?.start(f)
    f.drawing = performance.now()
  }
  painted(world, game) {
    const f = this.frame
    if (!f) return
    f.time = game.t
    f.enemies = game.mobs.length
    f.effects = game.fx.length
    f.resolution = world.rig.cols + 'x' + world.rig.rows
    // Modern.flush() is queued by drawGame. Include its JS and WebGL submission
    // in the draw time without treating that time as GPU execution.
    queueMicrotask(() => {
      f.draw = performance.now() - f.drawing
      this.timer?.end()
    })
  }
  finish() {
    this.timer?.dispose()
    const groups = new Map()
    for (const f of this.frames) {
      const key = f.stage + ' ' + f.profile
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(f)
    }
    return Array.from(groups.values(), (rows) => ({
      stage: rows[0].stage,
      profile: rows[0].profile,
      ...summarize(rows),
    }))
  }
}

export function deviceInfo() {
  // Coarse platform/browser families only. Never include a user agent, device
  // identifier, URL, input coordinates or saved game data in the report.
  const ua = navigator.userAgent
  const platform = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
      ? 'iOS'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Macintosh/.test(ua)
          ? 'macOS'
          : 'Otro'
  const browser = /Firefox|FxiOS/.test(ua)
    ? 'Firefox'
    : /Edg/.test(ua)
      ? 'Edge'
      : /SamsungBrowser/.test(ua)
        ? 'Samsung'
        : /Chrome|CriOS/.test(ua)
          ? 'Chrome'
          : /Safari/.test(ua)
            ? 'Safari'
            : 'Otro'
  return [platform, browser, innerWidth + 'x' + innerHeight, 'DPR ' + round(devicePixelRatio)].join(' · ')
}

export function reportText(info, rows, idle) {
  const ms = (v) => (v == null ? 'n/d' : v)
  return [
    'Walking Fibers · Rendimiento 2 · ' + info,
    ...(idle === undefined ? [] : ['Navegador en reposo · ' + ms(idle) + ' FPS']),
    'Tiempos en ms. Intervalos p50/p95/p99. Lógica, dibujo JS, GPU y espera táctil p95. Entre paréntesis, muestras.',
    ...rows.map((r) =>
      [
        `${r.stage} · ${r.profile} · ${r.resolution}`,
        `${r.frames} f / ${r.seconds} s · ${r.fps} FPS · ${r.p50}/${r.p95}/${r.p99} ms · ${r.stalls} >50 ms`,
        `Máx ${r.max} en t=${r.worstAt} s · lógica ${ms(r.worstLogic)} · dibujo ${ms(r.worstDraw)}`,
        [
          `P95 lógica ${ms(r.logic)}`,
          `dibujo ${ms(r.draw)}`,
          `GPU ${ms(r.gpu)} (${r.gpuCount})`,
          `tacto ${ms(r.touch)} (${r.touchCount})`,
          `picos de enemigos ${r.enemies} y de efectos ${r.effects}`,
        ].join(' · '),
      ].join('\n'),
    ),
  ].join('\n')
}
