// Exporta el expediente completo a Markdown.
import { FORM_GENERAL, FORM_CAPTURA, FORM_DIAGNOSTICO, FORM_OPTIMIZACION, camposVisibles } from '../config/formularios'
import { empresaActiva, matrizCorta } from '../config/empresaActiva'

const esc = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
const lista = (items) => (items || []).length ? items.map(i => `- ${i}`).join('\n') : '_Nada que señalar._'
const tabla = (cabeceras, filas) => {
  if (!filas?.length) return '_Sin datos._'
  return [
    `| ${cabeceras.join(' | ')} |`,
    `| ${cabeceras.map(() => '---').join(' | ')} |`,
    ...filas.map(f => `| ${f.map(esc).join(' | ')} |`)
  ].join('\n')
}
const sino = (b) => (b ? 'Sí' : 'No')

// Diagrama del flujo en Mermaid (se ve como gráfico en GitHub, Notion, Obsidian, VS Code…)
const mmd = (t) => String(t ?? '').replace(/["[\]{}()<>|#;]/g, ' ').replace(/\s+/g, ' ').trim()
function mermaidFlujo(pasos = [], marcar = () => '') {
  if (!pasos.length) return ''
  const roles = []
  pasos.forEach(p => { const r = p.rol || 'Sin rol'; if (!roles.includes(r)) roles.push(r) })
  const id = (i) => `P${i}`
  const out = ['```mermaid', 'flowchart LR']
  roles.forEach((rol, ri) => {
    out.push(`  subgraph R${ri}["${mmd(rol)}"]`)
    pasos.forEach((p, i) => {
      if ((p.rol || 'Sin rol') !== rol) return
      const texto = `${p.n}. ${mmd(p.accion)}${p.tiempo_min ? ` · ${p.tiempo_min} min` : ''}${marcar(p)}`
      out.push(p.decision ? `    ${id(i)}{"${texto}"}` : `    ${id(i)}["${texto}"]`)
    })
    out.push('  end')
  })
  pasos.slice(1).forEach((_p, i) => out.push(`  ${id(i)} --> ${id(i + 1)}`))
  out.push('```')
  return out.join('\n')
}

const TIPO_IA = { asistente: 'Asistente', automatizacion: 'Automatización', extraccion: 'Extracción de datos', analisis: 'Análisis', generacion: 'Generación de textos' }

function valorCampo(f, v) {
  if (v === undefined || v === null || v === '') return '—'
  if (f.type === 'multi') return (v || []).join(', ') || '—'
  if (f.type === 'multitexto') {
    const sel = (v.seleccion || []).map(s => (s === 'Otra' && v.otra ? `Otra: ${v.otra}` : s))
    return sel.join(', ') || '—'
  }
  if (f.type === 'lista') return null
  return String(v)
}

function datosForm(titulo, form, datos = {}) {
  const out = [`### ${titulo}`, '']
  camposVisibles(form, datos).forEach(f => {
    const v = datos[f.id]
    if (f.type === 'lista') {
      out.push('', `**${f.label}**`, '')
      out.push(tabla(f.columns.map(c => c.label), (v || []).map(r => f.columns.map(c => r?.[c.id] ?? ''))))
      out.push('')
    } else {
      out.push(`- **${f.label}:** ${valorCampo(f, v)}`)
    }
  })
  out.push('')
  return out.join('\n')
}

function comunes(j) {
  const out = []
  if ((j.supuestos || []).length) out.push('**Supuestos**', '', lista(j.supuestos), '')
  if ((j.datos_faltantes || []).length) out.push('**Datos que faltan**', '', lista(j.datos_faltantes), '')
  if (j.confianza) out.push(`_Confianza del análisis: ${j.confianza}_`, '')
  return out.join('\n')
}

const estadoRes = (r) => (!r ? '' : r.desactualizado ? ' _(desactualizado)_' : r.aprobado ? '' : ' _(sin aprobar)_')

const SECCIONES = {
  captura: (j) => [
    `**Objetivo:** ${j.objetivo || ''}`, '',
    `**Empieza cuando:** ${j.disparador || ''}  `,
    `**Termina cuando:** ${j.fin || ''}  `,
    `**Criterio de éxito:** ${j.criterio_exito || ''}`, '',
    '#### Flujo de trabajo', '',
    mermaidFlujo(j.pasos), '',
    '#### Pasos', '',
    tabla(['#', 'Acción', 'Rol', 'Sistema', 'Entrada', 'Salida', 'Min', 'Decisión'],
      (j.pasos || []).map(p => [p.n, p.accion, p.rol, p.sistema, p.entrada, p.salida, p.tiempo_min ?? '', sino(p.decision)])), '',
    '#### Roles', '',
    tabla(['Rol', 'Responsabilidad', 'Tipo'], (j.roles || []).map(r => [r.rol, r.responsabilidad, r.tipo])), '',
    '#### Puntos críticos', '', lista(j.puntos_criticos), '',
    '#### Señales de alerta', '', lista((j.senales_alerta || []).map(s => `**${s.tipo}:** ${s.detalle}`)), ''
  ].join('\n'),

  diagnostico: (j) => [
    j.resumen || '', '',
    '#### Causas', '',
    tabla(['Capa', 'Causa', 'Evidencia', 'Cómo genera el problema'], (j.causas || []).map(c => [c.capa, c.causa, c.evidencia, c.como_genera_problema])), '',
    `**Origen:** ${j.origen || ''}`, '',
    '#### Acciones', '',
    tabla(['#', 'Acción', 'Causa que resuelve', 'Impacto', 'Esfuerzo', 'Responsable'],
      (j.acciones || []).map(a => [a.prioridad, a.accion, a.causa_que_resuelve, a.impacto, a.esfuerzo, a.responsable_sugerido])), '',
    `**Si no se corrige en 90 días:** ${j.riesgo_90_dias || ''}`, '',
    '#### Alertas', '', lista(j.alertas), ''
  ].join('\n'),

  optimizacion: (j) => {
    const c = j.comparativa || {}
    const ia = j.oportunidades_ia || []
    const pasosIA = new Set(ia.flatMap(o => o.pasos || []))
    return [
      j.resumen || '', '',
      `**Comparativa${c.estimado ? ' (estimada)' : ''}:** ${c.pasos_antes ?? '—'} → ${c.pasos_despues ?? '—'} pasos · ${c.tiempo_antes_min ?? '—'} → ${c.tiempo_despues_min ?? '—'} min`, '',
      '#### Flujo optimizado', '',
      mermaidFlujo(j.proceso_futuro, p => `${p.cambio && p.cambio !== 'igual' ? ` · ${p.cambio}` : ''}${pasosIA.has(p.n) ? ' · IA' : ''}`), '',
      '#### Proceso futuro', '',
      tabla(['#', 'Acción', 'Rol', 'Sistema', 'Min', 'Automatizable', 'Herramienta', 'Cambio'],
        (j.proceso_futuro || []).map(p => [p.n, p.accion, p.rol, p.sistema, p.tiempo_min ?? '', sino(p.automatizable), p.herramienta, p.cambio])), '',
      '#### Pasos eliminados', '', lista((j.pasos_eliminados || []).map(p => `Paso ${p.paso_actual}: ${p.motivo}`)), '',
      '#### Mejoras', '',
      tabla(['Id', 'Tipo', 'Mejora', 'Pasos', 'Beneficio', 'Esfuerzo', 'Plazo', matrizCorta()],
        (j.mejoras || []).map(m => [m.id, m.tipo === 'rapida' ? 'Rápida' : 'De fondo', m.descripcion, (m.pasos_afectados || []).join(', '), m.beneficio, m.esfuerzo, m.plazo, sino(m.requiere_emea)])), '',
      ...(ia.length ? [
        '#### Oportunidades de IA', '',
        tabla(['Id', 'Caso de uso', 'Tipo', 'Herramienta', 'Qué hace', 'Pasos', 'Ahorro (min)', 'Esfuerzo', 'Disponibilidad', 'Supervisión humana'],
          ia.map(o => [o.id, o.titulo, TIPO_IA[o.tipo] || o.tipo, o.herramienta, o.que_hace, (o.pasos || []).join(', '), o.ahorro_min ?? '', o.esfuerzo, o.disponibilidad === 'aprobada' ? 'Aprobada' : 'Requiere aprobación', o.supervision])), ''
      ] : []),
      '#### Plan de implantación', '',
      tabla(['Fase', 'Acciones', 'Plazo'], (j.plan_implantacion || []).map(f => [f.fase, (f.acciones || []).join(', '), f.plazo])), '',
      '#### Riesgos del cambio', '', lista(j.riesgos_cambio), ''
    ].join('\n')
  },

  control: (j, r) => [
    ...(j.checklist || []).map(c => `- [${r?.marcas?.[c.id] ? 'x' : ' '}] **${c.id}** ${c.criterio}${c.paso ? ` _(paso ${c.paso})_` : ''}${c.critico ? ' · **crítico**' : ''}`), '',
    '#### Señales de mala ejecución', '', lista(j.senales_mala_ejecucion), '',
    '#### Consecuencias si no se cumple', '', lista(j.consecuencias_incumplimiento), ''
  ].join('\n'),

  sop: (j) => {
    const i = j.info || {}
    return [
      `**${j.nombre || ''}**`, '',
      `- **Rol responsable:** ${i.rol_responsable || ''}`,
      `- **Frecuencia:** ${i.frecuencia || ''}`,
      `- **Tiempo estimado:** ${i.tiempo_estimado || ''}`,
      `- **Herramientas:** ${(i.herramientas || []).join(', ')}`, '',
      `**Objetivo:** ${j.objetivo || ''}`, '',
      `**Cuándo se usa:** ${j.cuando_se_usa || ''}`, '',
      '#### Paso a paso', '',
      tabla(['#', 'Qué se hace', 'Cómo', 'Criterio de éxito'], (j.pasos || []).map(p => [p.n, p.que, p.como, p.criterio_exito])), '',
      '#### Checklist final', '', ...(j.checklist_final || []).map(c => `- [ ] ${c}`), '',
      '#### Errores comunes', '', tabla(['Error', 'Qué hacer'], (j.errores_comunes || []).map(e => [e.error, e.que_hacer])), '',
      '#### Excepciones', '', lista(j.excepciones), '',
      '#### Decisiones que NO toma este rol', '', lista(j.decisiones_fuera_del_rol), ''
    ].join('\n')
  },

  informe: (j) => [
    `**${j.titulo || ''}**`, '',
    j.resumen_ejecutivo || '', '',
    '#### Qué funciona', '', lista(j.que_funciona), '',
    '#### Qué no funciona', '', lista(j.que_no_funciona), '',
    '#### Decisiones a tomar ahora', '', tabla(['Decisión', 'Por qué'], (j.decisiones_ahora || []).map(d => [d.decision, d.por_que])), '',
    '#### Pueden esperar', '', lista(j.decisiones_pueden_esperar), '',
    '#### Riesgos a 30-90 días', '', lista(j.riesgos_30_90_dias), '',
    ...(j.apuesta_ia ? ['#### Inteligencia artificial: por dónde empezar', '', j.apuesta_ia, ''] : [])
  ].join('\n')
}

const TITULOS = {
  captura: '1. Proceso actual',
  diagnostico: '2. Diagnóstico',
  optimizacion: '3. Proceso optimizado',
  control: '4. Checklist de control',
  sop: '5a. SOP',
  informe: '5b. Informe ejecutivo'
}

export function expedienteToMarkdown(exp) {
  const g = exp.datos?.general || {}
  const out = [
    `# ${g.nombre_proceso || 'Proceso sin nombre'}`, '',
    `Análisis de proceso · ${empresaActiva().nombre} · ${[g.area_negocio, g.funcion === 'Otra' ? g.funcion_otra : g.funcion, g.pais].filter(Boolean).join(' · ')}  `,
    `Autor: ${exp.autor || ''} · Actualizado: ${new Date(exp.actualizado).toLocaleString('es-ES')}`, '',
    '## Datos aportados', '',
    datosForm('Datos del análisis', FORM_GENERAL, exp.datos?.general),
    datosForm('Captura del proceso', FORM_CAPTURA, exp.datos?.captura),
    datosForm('Problemas', FORM_DIAGNOSTICO, exp.datos?.diagnostico),
    datosForm('Condiciones de optimización', FORM_OPTIMIZACION, exp.datos?.optimizacion)
  ]
  Object.keys(TITULOS).forEach(k => {
    const r = exp.resultados?.[k]
    if (!r?.json) return
    out.push(`## ${TITULOS[k]}${estadoRes(r)}`, '', SECCIONES[k](r.json, r), comunes(r.json))
  })
  return out.join('\n')
}

// Consulta de una herramienta suelta: datos + un único resultado
export function consultaToMarkdown(exp, herramienta, formBasico) {
  const g = exp.datos?.general || {}
  const r = exp.resultados?.[herramienta.ia]
  const out = [
    `# ${herramienta.titulo}: ${g.nombre_proceso || 'Proceso sin nombre'}`, '',
    `${empresaActiva().nombre} · ${[g.area_negocio, g.funcion === 'Otra' ? g.funcion_otra : g.funcion, g.pais].filter(Boolean).join(' · ')}  `,
    `Autor: ${exp.autor || ''} · Actualizado: ${new Date(exp.actualizado).toLocaleString('es-ES')}`, '',
    '## Datos aportados', '',
    datosForm('Proceso', formBasico, exp.datos?.general),
    datosForm('Detalle', herramienta.form, exp.datos?.modulo)
  ]
  if (r?.json) {
    out.push(`## Resultado: ${TITULOS[herramienta.ia].replace(/^[0-9a-z]+\. /, '')}${r.desactualizado ? ' _(desactualizado)_' : ''}`, '', SECCIONES[herramienta.ia](r.json, r), comunes(r.json))
  }
  return out.join('\n')
}

function nombreArchivo(texto) {
  return (texto || 'analisis-proceso')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 _-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'analisis-proceso'
}

function descargar(md, nombre) {
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${nombre}.md`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function descargarMarkdownConsulta(exp, herramienta, formBasico) {
  descargar(consultaToMarkdown(exp, herramienta, formBasico), nombreArchivo(`${herramienta.key} ${exp.datos?.general?.nombre_proceso || ''}`))
}

export function descargarMarkdown(exp) {
  descargar(expedienteToMarkdown(exp), nombreArchivo(exp.datos?.general?.nombre_proceso))
}
