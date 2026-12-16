// Biblioteca de procesos: resumen de cada análisis completo para el panel de dirección.
// Se calcula en el servidor para no enviar al navegador todos los resultados de todos los análisis.

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const suma = (pasos = []) => {
  const conTiempo = pasos.filter(p => num(p.tiempo_min) !== null)
  return conTiempo.length ? conTiempo.reduce((s, p) => s + p.tiempo_min, 0) : null
}

// Ejecuciones al año según la frecuencia del formulario (días laborables: 220)
const POR_FRECUENCIA = {
  'Varias veces al día': 660,
  Diaria: 220,
  Semanal: 48,
  Mensual: 12,
  Trimestral: 4,
  Anual: 1
}
const POR_PERIODO = { dia: 220, semana: 48, mes: 12, trimestre: 4, ano: 1 }

const sinAcentos = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// «200 pedidos/mes», «unas 15 a la semana», «1.500 al año» → ejecuciones al año
export function ejecucionesAnio(frecuencia, volumen) {
  if (volumen) {
    const t = sinAcentos(String(volumen))
    const m = t.match(/(\d[\d.,]*)\D{0,40}?(?:\/|\bal?\b|\bpor\b|\bcada\b|\bla\b)\s*(dia|semana|mes|trimestre|ano)/)
    if (m) {
      const n = Number(m[1].replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'))
      if (Number.isFinite(n) && n > 0) return Math.round(n * POR_PERIODO[m[2]])
    }
  }
  return POR_FRECUENCIA[frecuencia] ?? null
}

// Sistemas citados en el formulario y en los pasos del proceso actual
function sistemasDe(exp) {
  const out = new Map()
  // «Oracle R12 (ERP)» y «Oracle R12» son el mismo; «Outlook/Teams» son dos
  const add = (s) => String(s || '').split(/\s*(?:\/|,|;|\+|\by\b)\s*/).forEach(parte => {
    const v = parte.replace(/\s*\(.*?\)\s*/g, ' ').trim()
    if (!v || v === 'Otra' || v === '—' || v.length < 2) return
    const k = sinAcentos(v)
    if (!out.has(k)) out.set(k, v)
  })
  const sel = exp.datos?.captura?.sistemas
  ;(sel?.seleccion || []).forEach(add)
  if (sel?.otra) add(sel.otra)
  ;(exp.resultados?.captura?.json?.pasos || []).forEach(p => add(p.sistema))
  return [...out.values()]
}

export const publicado = (exp) => !!exp.datos?.publicacion?.publicado

export function resumen(exp, propio) {
  const g = exp.datos?.general || {}
  const cap = exp.resultados?.captura?.json || {}
  const diag = exp.resultados?.diagnostico?.json || {}
  const opt = exp.resultados?.optimizacion?.json || {}
  const inf = exp.resultados?.informe?.json || {}
  const c = opt.comparativa || {}

  const tAntes = num(c.tiempo_antes_min) ?? suma(cap.pasos)
  const tDespues = num(c.tiempo_despues_min) ?? suma(opt.proceso_futuro)
  const ahorroMin = tAntes !== null && tDespues !== null ? Math.max(0, tAntes - tDespues) : null
  const ejec = ejecucionesAnio(exp.datos?.captura?.frecuencia, exp.datos?.captura?.volumen)
  const ia = opt.oportunidades_ia || []

  return {
    id: exp.id,
    nombre: g.nombre_proceso || 'Sin nombre',
    area: g.area_negocio || '',
    funcion: (g.funcion === 'Otra' ? g.funcion_otra : g.funcion) || '',
    pais: g.pais || '',
    autor: exp.autor || '',
    propio,
    publicado: publicado(exp),
    estado: exp.estado,
    actualizado: exp.actualizado,
    pasos: Object.fromEntries(Object.entries(exp.resultados || {}).map(([k, r]) => [k, { aprobado: !!r.aprobado, desactualizado: !!r.desactualizado }])),
    frecuencia: exp.datos?.captura?.frecuencia || '',
    volumen: exp.datos?.captura?.volumen || '',
    ejecucionesAnio: ejec,
    tAntes,
    tDespues,
    estimado: c.estimado !== false,
    pasosAntes: num(c.pasos_antes) ?? (cap.pasos?.length || null),
    pasosDespues: num(c.pasos_despues) ?? (opt.proceso_futuro?.length || null),
    ahorroMin,
    horasAnio: ahorroMin !== null && ejec ? Math.round((ahorroMin * ejec) / 60) : null,
    resumen: inf.resumen_ejecutivo || opt.resumen || diag.resumen || '',
    causas: (diag.causas || []).map(x => ({ causa: x.causa, capa: x.capa })),
    acciones: (diag.acciones || []).map(x => ({ accion: x.accion, impacto: x.impacto, esfuerzo: x.esfuerzo, responsable: x.responsable_sugerido })),
    mejoras: (opt.mejoras || []).map(m => ({ id: m.id, tipo: m.tipo, descripcion: m.descripcion, beneficio: m.beneficio, esfuerzo: m.esfuerzo, plazo: m.plazo, emea: !!m.requiere_emea })),
    ia: ia.map(o => ({ id: o.id, titulo: o.titulo, herramienta: o.herramienta, tipo: o.tipo, disponibilidad: o.disponibilidad, ahorro_min: num(o.ahorro_min), esfuerzo: o.esfuerzo })),
    alertas: (cap.senales_alerta || []).map(a => a.tipo),
    sistemas: sistemasDe(exp)
  }
}
