import { reportText } from './metrics.js'

const $ = (id) => document.getElementById(id)
const panel = $('performancePanel')
$('closeTest').onclick = () => panel.close()

export function offerTest(run) {
  $('testIntro').hidden = false
  $('testReport').hidden = true
  $('testKind').textContent = 'Prueba local'
  $('testTitle').textContent = 'Medir rendimiento'
  $('closeTest').textContent = 'Volver al menú'
  $('runTest').onclick = () => {
    panel.close()
    run()
  }
  panel.showModal()
  panel.scrollTop = 0
}

export function showReport(info, rows, automatic, idle) {
  $('testIntro').hidden = true
  $('testReport').hidden = false
  $('testKind').textContent = idle ? 'Reposo · ' + idle + ' FPS' : automatic ? 'Prueba local' : 'Partida'
  $('testTitle').textContent = rows.length ? 'Rendimiento' : 'Faltan datos'
  $('closeTest').textContent = automatic ? 'Volver al menú' : 'Cerrar'
  const table = $('testRows')
  table.replaceChildren()
  for (const r of rows) {
    const row = table.insertRow()
    for (const text of [r.stage, r.profile, r.fps, r.p95, r.stalls]) row.insertCell().textContent = text
  }
  const text = reportText(info, rows, idle)
  const raw = $('rawReport')
  raw.hidden = true
  raw.value = text
  const status = $('copyStatus')
  status.textContent = rows.length
    ? 'Copia los datos y pégalos en el chat.'
    : 'Vuelve a medir y deja correr el juego unos segundos.'
  $('copyReport').hidden =
    $('downloadReport').hidden =
    $('explainMetrics').hidden =
    table.closest('table').hidden =
      !rows.length
  $('copyReport').onclick = async () => {
    try {
      await navigator.clipboard.writeText(text)
      status.textContent = 'Informe copiado. Pégalo en el chat.'
    } catch {
      status.textContent = 'Mantén pulsado el texto y selecciona Copiar.'
      raw.hidden = false
      raw.focus()
      raw.select()
      raw.setSelectionRange(0, text.length)
    }
  }
  $('downloadReport').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    a.download = 'walking-fibers-rendimiento.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  panel.showModal()
  panel.scrollTop = 0
}
