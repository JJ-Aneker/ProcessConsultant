// Utilidades de datos para los gráficos. Sin colores fijos: todo sale de las variables --viz-*.

export const colorSerie = (i) => `var(--viz-${(i % 8) + 1})`

export const COLOR_CAMBIO = {
  nuevo: 'var(--viz-nuevo)',
  modificado: 'var(--viz-modificado)',
  igual: 'var(--viz-igual)'
}

export const ETIQUETA_CAMBIO = { nuevo: 'Nuevo', modificado: 'Modificado', igual: 'Igual' }

export const TIPO_IA = {
  asistente: 'Asistente',
  automatizacion: 'Automatización',
  extraccion: 'Extracción de datos',
  analisis: 'Análisis',
  generacion: 'Generación de textos'
}

export const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)

export function fmtMin(v) {
  const n = num(v)
  if (n === null) return '—'
  if (n < 60) return `${Math.round(n)} min`
  const h = Math.floor(n / 60)
  const m = Math.round(n % 60)
  return m ? `${h} h ${m} min` : `${h} h`
}

export const pct = (parte, total) => (total ? Math.round((parte / total) * 100) : 0)

// Roles en orden de aparición, con su color
export function rolesDe(pasos = []) {
  const orden = []
  pasos.forEach(p => {
    const r = (p.rol || 'Sin rol').trim()
    if (!orden.includes(r)) orden.push(r)
  })
  return orden.map((rol, i) => ({ rol, color: colorSerie(i) }))
}

export function mapaColoresRol(...listasPasos) {
  const todos = listasPasos.flat().filter(Boolean)
  return Object.fromEntries(rolesDe(todos).map(r => [r.rol, r.color]))
}

// Datos cruzados para el flujo: qué mejoras e IA tocan cada paso
export function indicePorPaso(lista = [], clave) {
  const idx = {}
  lista.forEach(item => (item[clave] || []).forEach(n => {
    (idx[n] = idx[n] || []).push(item)
  }))
  return idx
}

export const sumaTiempos = (pasos = []) => pasos.reduce((s, p) => s + (num(p.tiempo_min) || 0), 0)
export const hayTiempos = (pasos = []) => pasos.some(p => num(p.tiempo_min) !== null)
