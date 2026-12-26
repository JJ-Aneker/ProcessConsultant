// Genera el documento Word (.docx) de un análisis con el estilo del Document Generator de TheJTool.
// Se carga bajo demanda (import dinámico) para no pesar en la carga inicial de la app.
import { Document, Packer, Paragraph, TextRun, ImageRun, AlignmentType, TableOfContents } from 'docx'
import {
  C, F, PAGE_W, PAGE_H, MAR_LAT, MAR_BOT, PAGE_PROPS, TEXTOS, ESTILOS, NUMERACION,
  scTungsten, p, pEtiqueta, h1, h2, h3, b1, lista, gap, pageBreak, hline, nota, destacado,
  tabla, tablaClaveValor, imagen, cabecera, pie, cabeceraVacia, pieVacio
} from './estilo'
import { capturarGraficos } from './capturas'
import { empresaActiva, capaExterna, etiquetaTipoRol, matrizCorta } from '../../config/empresaActiva'
import { razonSocial } from '../../config/empresaConfig'

const NIVEL = { alto: 'Alto', medio: 'Medio', bajo: 'Bajo' }
const CAPAS = { proceso: 'Proceso', rol: 'Roles', decision: 'Decisiones', comunicacion: 'Comunicación', sistema: 'Sistemas', get externa() { return capaExterna() } }
const CAMBIO = { nuevo: 'Nuevo', modificado: 'Modificado', igual: 'Igual' }
const TIPO_ALERTA = { dependencia_persona: 'Dependencia de una persona', decision_mal_ubicada: 'Decisión mal ubicada', paso_innecesario: 'Paso innecesario', sin_dueno: 'Paso sin dueño', otro: 'Otro' }
const TIPO_IA = { asistente: 'Asistente', automatizacion: 'Automatización', extraccion: 'Extracción de datos', analisis: 'Análisis', generacion: 'Generación de textos' }

const sino = (b) => (b ? 'Sí' : 'No')
const min = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${v} min` : '—')
const fecha = (d) => new Date(d || Date.now()).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })
const funcionDe = (g) => (g.funcion === 'Otra' ? g.funcion_otra : g.funcion) || ''

// ---------- Portadas ----------
function portadaImagen(img, d) {
  return [
    new Paragraph({
      children: [new ImageRun({
        type: 'png',
        data: img,
        transformation: { width: Math.round(PAGE_W / 15), height: Math.round(PAGE_H / 15) },
        floating: {
          horizontalPosition: { offset: 0, relative: 'page' },
          verticalPosition: { offset: 0, relative: 'page' },
          allowOverlap: true,
          behindDocument: true,
          layoutInCell: true,
          wrappingStyle: 'none'
        }
      })]
    }),
    ...Array.from({ length: 10 }, gap),
    new Paragraph({
      indent: { left: MAR_LAT },
      alignment: AlignmentType.LEFT,
      spacing: { after: 200 },
      children: [new TextRun({ text: scTungsten(d.titulo), font: F.H1, size: 160, color: C.WHITE })]
    }),
    new Paragraph({
      indent: { left: MAR_LAT },
      spacing: { after: 80 },
      children: [new TextRun({ text: d.tipoDoc.toUpperCase(), font: F.BODY, size: 48, color: C.WHITE })]
    }),
    new Paragraph({
      indent: { left: MAR_LAT },
      spacing: { after: 240 },
      children: [new TextRun({ text: d.subtitulo, font: F.BODY, size: 48, color: C.WHITE })]
    }),
    ...Array.from({ length: 16 }, gap),
    new Paragraph({
      indent: { left: MAR_LAT },
      spacing: { after: MAR_BOT },
      children: [new TextRun({ text: `v${d.version} · ${d.fecha}`, font: F.BODY, size: 32, color: C.WHITE })]
    })
  ]
}

function portadaTexto(d) {
  return [
    ...Array.from({ length: 12 }, gap),
    p(scTungsten(d.titulo), { font: F.H1, size: 96, color: C.DARK, sa: 0, left: true }),
    ...Array.from({ length: 4 }, gap),
    p(`${d.tipoDoc} · ${d.subtitulo}`, { size: 40, color: C.DARK, sb: 80, sa: 400, left: true }),
    hline(),
    p(`v${d.version}  ·  ${d.fecha}`, { size: 18, color: C.GREY, sa: 0 })
  ]
}

function contraportada() {
  return [
    ...Array.from({ length: 20 }, gap),
    hline(),
    p(TEXTOS.contraportada.empresa, { size: 18, bold: true, sa: 80 }),
    ...(TEXTOS.contraportada.direccion ? [p(TEXTOS.contraportada.direccion, { size: 16, color: C.GREY, sa: 60 })] : []),
    ...(TEXTOS.contraportada.web ? [p(TEXTOS.contraportada.web, { size: 16, color: C.GREY, sa: 160 })] : []),
    p(`© ${razonSocial(empresaActiva())} ${new Date().getFullYear()}`, { size: 14, color: C.GREY, italic: true, sa: 0 })
  ]
}

// ---------- Ficha y uso del documento ----------
function ficha(exp, d) {
  const g = exp.datos?.general || {}
  return [
    h1('Ficha de documento'),
    tablaClaveValor([
      ['Título de documento', `${d.titulo} - ${d.tipoDoc}`],
      ['Fecha del documento', d.fecha],
      ['Autor/es del documento', exp.autor || '—'],
      ['Área de negocio', g.area_negocio || '—'],
      ['Función', funcionDe(g) || '—'],
      ['País', g.pais || '—'],
      ['Estado del análisis', d.estado],
      ['Documentos relacionados', '—']
    ]),
    gap(),
    h2('Historial de documento'),
    tabla(
      [{ titulo: 'Versión', peso: 8, center: true }, { titulo: 'Fecha', peso: 14 }, { titulo: 'Comentarios', peso: 52 }, { titulo: 'Modificado por', peso: 26 }],
      [[d.version, d.fecha, 'Documento original', exp.autor || '—'], ['', '', '', '']]
    ),
    gap(),
    h2('Cómo se ha elaborado'),
    p(`Este documento recoge el análisis del proceso realizado con Nagare, el analizador de procesos de ${empresaActiva().nombre}. El responsable del área describe el proceso y sus problemas; la IA ordena la información, diagnostica las causas y propone el proceso optimizado. Cada resultado lo revisa y aprueba el responsable antes de darlo por bueno.`),
    p(`Las cifras de tiempos y ahorros son estimaciones salvo que se indique lo contrario. Documento de uso interno: no lo distribuyas fuera de ${empresaActiva().nombre} sin autorización.`, { italic: true, color: C.GREY })
  ]
}

// Aviso de resultado sin aprobar o desactualizado
function avisoEstado(r) {
  if (!r) return []
  if (r.desactualizado) return [nota('Este apartado se generó con datos que han cambiado después. Conviene revisarlo.'), gap()]
  if (!r.aprobado) return [nota('Resultado pendiente de aprobación por el responsable del proceso.'), gap()]
  return []
}

function supuestos(j) {
  const s = j.supuestos || []
  const f = j.datos_faltantes || []
  if (!s.length && !f.length && !j.confianza) return []
  const out = [h3('Supuestos y datos pendientes')]
  if (j.confianza) out.push(pEtiqueta('Confianza del análisis', j.confianza))
  if (s.length) out.push(p('Supuestos con los que se ha trabajado:', { bold: true, sa: 60 }), ...s.map(b1))
  if (f.length) out.push(p('Datos que faltan para afinar el análisis:', { bold: true, sa: 60, sb: 80 }), ...f.map(b1))
  return out
}

// ---------- Capítulos ----------
function capInforme(j, r, res, img) {
  const opt = res.optimizacion?.json || {}
  const cap = res.captura?.json || {}
  const diag = res.diagnostico?.json || {}
  const c = opt.comparativa || {}
  const ia = opt.oportunidades_ia || []
  const mejoras = opt.mejoras || []
  const tA = c.tiempo_antes_min
  const tD = c.tiempo_despues_min
  const indicadores = [
    tA != null && ['Tiempo por ejecución', `${min(tA)} → ${min(tD)}${c.estimado ? ' (estimado)' : ''}`],
    tA && tD != null && ['Reducción de tiempo', `${Math.round((1 - tD / tA) * 100)} %`],
    (c.pasos_antes ?? (cap.pasos || []).length) ? ['Pasos del proceso', `${c.pasos_antes ?? (cap.pasos || []).length} → ${c.pasos_despues ?? (opt.proceso_futuro || []).length}`] : null,
    (diag.causas || []).length ? ['Causas detectadas', `${diag.causas.length} (${(diag.acciones || []).length} acciones propuestas)`] : null,
    mejoras.length ? ['Mejoras propuestas', `${mejoras.filter(m => m.tipo === 'rapida').length} rápidas · ${mejoras.filter(m => m.tipo !== 'rapida').length} de fondo`] : null,
    ia.length ? ['Oportunidades de IA', `${ia.length} (${ia.filter(o => o.disponibilidad === 'aprobada').length} con herramienta aprobada)`] : null,
    ia.some(o => typeof o.ahorro_min === 'number') ? ['Ahorro estimado con IA', `hasta ${ia.reduce((s, o) => s + (o.ahorro_min || 0), 0)} min por ejecución`] : null
  ].filter(Boolean)

  return [
    h1('Informe ejecutivo'),
    ...avisoEstado(r),
    p(j.titulo, { bold: true, size: 22, sa: 120 }),
    destacado(j.resumen_ejecutivo || ''),
    gap(),
    ...(indicadores.length ? [h2('Indicadores clave'), tabla([{ titulo: 'Indicador', peso: 40 }, { titulo: 'Valor', peso: 60 }], indicadores), gap()] : []),
    ...imagen(img.flujo_futuro, 'Flujo de trabajo del proceso optimizado'),
    h2('Qué funciona'), ...lista(j.que_funciona),
    h2('Qué no funciona'), ...lista(j.que_no_funciona),
    h2('Decisiones a tomar ahora'),
    tabla([{ titulo: 'Decisión', peso: 50 }, { titulo: 'Por qué', peso: 50 }], (j.decisiones_ahora || []).map(x => [x.decision, x.por_que])),
    h2('Pueden esperar'), ...lista(j.decisiones_pueden_esperar),
    h2('Riesgos a 30-90 días'), ...lista(j.riesgos_30_90_dias),
    ...(j.apuesta_ia ? [h2('Inteligencia artificial: por dónde empezar'), destacado(j.apuesta_ia), gap()] : []),
    ...imagen(img.antes_despues, 'Antes y después'),
    ...imagen(img.ahorro_ia, 'Ahorro estimado con IA'),
    ...supuestos(j)
  ]
}

function capCaptura(j, r, img) {
  return [
    h1('Proceso actual'),
    ...avisoEstado(r),
    pEtiqueta('Objetivo', j.objetivo),
    pEtiqueta('Empieza cuando', j.disparador),
    pEtiqueta('Termina cuando', j.fin),
    pEtiqueta('Criterio de éxito', j.criterio_exito),
    ...((j.senales_alerta || []).length ? [h2('Señales de alerta'), tabla(
      [{ titulo: 'Tipo', peso: 30 }, { titulo: 'Detalle', peso: 70 }],
      j.senales_alerta.map(s => [{ text: TIPO_ALERTA[s.tipo] || s.tipo, bold: true }, s.detalle])
    )] : []),
    h2('Flujo de trabajo'),
    ...imagen(img.flujo_actual, 'Flujo del proceso actual (una columna por rol)'),
    h2('Pasos del proceso'),
    tabla(
      [{ titulo: '#', peso: 5, center: true }, { titulo: 'Acción', peso: 33 }, { titulo: 'Rol', peso: 16 }, { titulo: 'Sistema', peso: 14 }, { titulo: 'Salida', peso: 18 }, { titulo: 'Min', peso: 7, center: true }, { titulo: 'Decisión', peso: 9, center: true }],
      (j.pasos || []).map(x => [x.n, x.accion, x.rol, x.sistema, x.salida, x.tiempo_min ?? '—', sino(x.decision)])
    ),
    ...imagen(img.tiempo_paso, 'Dónde se va el tiempo'),
    h2('Roles'),
    tabla([{ titulo: 'Rol', peso: 25 }, { titulo: 'Responsabilidad', peso: 55 }, { titulo: 'Tipo', peso: 20 }],
      (j.roles || []).map(x => [{ text: x.rol, bold: true }, x.responsabilidad, etiquetaTipoRol(x.tipo)])),
    h2('Puntos críticos'), ...lista(j.puntos_criticos),
    ...supuestos(j)
  ]
}

function capDiagnostico(j, r, img) {
  const causas = j.causas || []
  const capas = [...new Set(causas.map(c => c.capa))]
  return [
    h1('Diagnóstico'),
    ...avisoEstado(r),
    destacado(j.resumen || '', 'Qué está pasando'),
    gap(),
    h2('Causas, por capa'),
    ...imagen(img.causas, 'Número de causas por capa'),
    ...capas.flatMap(capa => [
      h3(CAPAS[capa] || capa),
      ...causas.filter(c => c.capa === capa).flatMap(c => [
        p(c.causa, { bold: true, sa: 40 }),
        pEtiqueta('Evidencia', c.evidencia, { sa: 40 }),
        pEtiqueta('Cómo genera el problema', c.como_genera_problema)
      ])
    ]),
    pEtiqueta('Origen', j.origen),
    h2('Acciones, por prioridad'),
    tabla(
      [{ titulo: '#', peso: 5, center: true }, { titulo: 'Acción', peso: 35 }, { titulo: 'Causa que resuelve', peso: 25 }, { titulo: 'Impacto', peso: 9, center: true }, { titulo: 'Esfuerzo', peso: 9, center: true }, { titulo: 'Responsable', peso: 17 }],
      (j.acciones || []).map(a => [a.prioridad, a.accion, a.causa_que_resuelve, NIVEL[a.impacto] || a.impacto, NIVEL[a.esfuerzo] || a.esfuerzo, a.responsable_sugerido])
    ),
    ...imagen(img.matriz, 'Prioridades: impacto × esfuerzo'),
    h2('Si no se corrige en 90 días'),
    destacado(j.riesgo_90_dias || ''),
    gap(),
    h2('Alertas'), ...lista(j.alertas),
    ...supuestos(j)
  ]
}

function capOptimizacion(j, r, img) {
  const c = j.comparativa || {}
  const mejoras = j.mejoras || []
  const ia = j.oportunidades_ia || []
  const tablaMejoras = (tipo) => tabla(
    [{ titulo: 'Id', peso: 6, center: true }, { titulo: 'Mejora', peso: 32 }, { titulo: 'Pasos', peso: 8, center: true }, { titulo: 'Beneficio', peso: 26 }, { titulo: 'Esfuerzo', peso: 9, center: true }, { titulo: 'Plazo', peso: 11 }, { titulo: matrizCorta(), peso: 8, center: true }],
    mejoras.filter(m => (tipo === 'rapida' ? m.tipo === 'rapida' : m.tipo !== 'rapida'))
      .map(m => [{ text: m.id, bold: true }, m.descripcion, (m.pasos_afectados || []).join(', '), m.beneficio, NIVEL[m.esfuerzo] || m.esfuerzo, m.plazo, sino(m.requiere_emea)]),
    { vacio: 'Ninguna.' }
  )
  return [
    h1('Proceso optimizado'),
    ...avisoEstado(r),
    destacado(j.resumen || ''),
    gap(),
    tabla([{ titulo: 'Comparativa', peso: 40 }, { titulo: 'Antes', peso: 30, center: true }, { titulo: 'Después', peso: 30, center: true }], [
      ['Pasos', c.pasos_antes ?? '—', { text: c.pasos_despues ?? '—', bold: true }],
      ['Tiempo por ejecución', min(c.tiempo_antes_min), { text: min(c.tiempo_despues_min), bold: true }]
    ]),
    ...(c.estimado ? [p('Cifras estimadas por la IA.', { italic: true, color: C.GREY, size: 16, sb: 60 })] : []),
    ...imagen(img.antes_despues, 'Antes y después'),
    h2('Flujo de trabajo optimizado'),
    ...imagen(img.flujo_futuro, 'Flujo del proceso optimizado (una columna por rol)'),
    h2('Pasos del proceso optimizado'),
    tabla(
      [{ titulo: '#', peso: 5, center: true }, { titulo: 'Acción', peso: 33 }, { titulo: 'Rol', peso: 15 }, { titulo: 'Sistema', peso: 14 }, { titulo: 'Min', peso: 7, center: true }, { titulo: 'Automatizable', peso: 14 }, { titulo: 'Cambio', peso: 12, center: true }],
      (j.proceso_futuro || []).map(x => [x.n, x.accion, x.rol, x.sistema, x.tiempo_min ?? '—', x.automatizable ? `Sí${x.herramienta ? ` (${x.herramienta})` : ''}` : 'No', CAMBIO[x.cambio] || x.cambio])
    ),
    ...((j.pasos_eliminados || []).length ? [h3('Pasos que se eliminan del proceso actual'), ...j.pasos_eliminados.map(x => b1(`Paso ${x.paso_actual}: ${x.motivo}`))] : []),
    h2('Mejoras rápidas'), tablaMejoras('rapida'),
    h2('Mejoras de fondo'), tablaMejoras('fondo'),
    ...(ia.length ? [
      h2('Oportunidades de inteligencia artificial'),
      p(`Casos de uso en los que la IA ahorra tiempo o reduce errores. Las decisiones sobre precios, descuentos, contratos y ante el cliente${empresaActiva().matriz ? ` o ${empresaActiva().matriz}` : ''} las toma siempre una persona.`),
      ...imagen(img.ahorro_ia, 'Ahorro estimado por oportunidad de IA'),
      ...ia.flatMap(o => [
        h3(`${o.id} · ${o.titulo}`),
        tablaClaveValor([
          ['Herramienta', `${o.herramienta}${o.disponibilidad === 'aprobada' ? ' (aprobada)' : ' (requiere aprobación)'}`],
          ['Tipo', TIPO_IA[o.tipo] || o.tipo],
          ['Qué hace', o.que_hace],
          ['Beneficio', o.beneficio],
          ['Pasos del proceso', (o.pasos || []).join(', ') || '—'],
          ['Ahorro estimado', typeof o.ahorro_min === 'number' ? `${o.ahorro_min} min por ejecución` : 'Sin estimar'],
          ['Esfuerzo', NIVEL[o.esfuerzo] || o.esfuerzo],
          ['Supervisión humana', o.supervision]
        ]),
        gap()
      ])
    ] : []),
    h2('Plan de implantación'),
    ...imagen(img.hoja_ruta, 'Hoja de ruta'),
    tabla([{ titulo: 'Fase', peso: 35 }, { titulo: 'Acciones', peso: 35 }, { titulo: 'Plazo', peso: 30 }],
      (j.plan_implantacion || []).map(f => [{ text: f.fase, bold: true }, (f.acciones || []).join(', '), f.plazo])),
    h2('Riesgos del cambio'), ...lista(j.riesgos_cambio),
    ...supuestos(j)
  ]
}

function capControl(j, r) {
  const marcas = r?.marcas || {}
  return [
    h1('Checklist de control'),
    ...avisoEstado(r),
    p('Cada punto se marca como cumplido o no cumplido, sin interpretación. Los puntos críticos aparecen resaltados.'),
    tabla(
      [{ titulo: '', peso: 5, center: true }, { titulo: 'Id', peso: 7, center: true }, { titulo: 'Criterio verificable', peso: 62 }, { titulo: 'Paso', peso: 9, center: true }, { titulo: 'Crítico', peso: 10, center: true }],
      (j.checklist || []).map(c => [
        marcas[c.id] ? '☒' : '☐',
        { text: c.id, bold: true },
        { text: c.criterio, bold: c.critico },
        c.paso || '—',
        c.critico ? { text: 'Sí', bold: true, color: C.RED } : 'No'
      ])
    ),
    h2('Señales de mala ejecución'), ...lista(j.senales_mala_ejecucion),
    h2('Consecuencias si no se cumple'), ...lista(j.consecuencias_incumplimiento),
    ...supuestos(j)
  ]
}

function capSop(j, r) {
  const i = j.info || {}
  return [
    h1('Procedimiento operativo (SOP)'),
    ...avisoEstado(r),
    p(j.nombre, { bold: true, size: 22 }),
    tablaClaveValor([
      ['Rol responsable', i.rol_responsable],
      ['Frecuencia', i.frecuencia],
      ['Tiempo estimado', i.tiempo_estimado],
      ['Herramientas', (i.herramientas || []).join(', ')]
    ]),
    gap(),
    pEtiqueta('Objetivo', j.objetivo),
    pEtiqueta('Cuándo se usa', j.cuando_se_usa),
    h2('Paso a paso'),
    tabla([{ titulo: '#', peso: 5, center: true }, { titulo: 'Qué se hace', peso: 28 }, { titulo: 'Cómo', peso: 40 }, { titulo: 'Criterio de éxito', peso: 27 }],
      (j.pasos || []).map(x => [x.n, { text: x.que, bold: true }, x.como, x.criterio_exito])),
    h2('Checklist final'), ...(j.checklist_final || []).map(c => p(`☐  ${c}`, { sa: 60 })),
    h2('Errores comunes'),
    tabla([{ titulo: 'Error', peso: 45 }, { titulo: 'Qué hacer', peso: 55 }], (j.errores_comunes || []).map(e => [e.error, e.que_hacer])),
    h2('Excepciones'), ...lista(j.excepciones),
    h2('Decisiones que no toma este rol'), ...lista(j.decisiones_fuera_del_rol),
    ...supuestos(j)
  ]
}

// ---------- Documento ----------
const ESTADO = { borrador: 'Borrador', en_curso: 'En curso', completado: 'Completado' }

/**
 * @param exp expediente completo
 * @param opciones { contenido: 'completo'|'informe', portada: { modo: 'ninguna'|'defecto'|'personalizada', url },
 *                   graficos: boolean, version: string, tipoDoc?: string }
 */
export async function generarWord(exp, opciones, onProgreso) {
  const res = exp.resultados || {}
  const g = exp.datos?.general || {}
  const soloInforme = opciones.contenido === 'informe' && res.informe?.json
  const d = {
    titulo: g.nombre_proceso || 'Proceso sin nombre',
    tipoDoc: opciones.tipoDoc || (soloInforme ? 'Informe ejecutivo' : 'Análisis de proceso'),
    subtitulo: [empresaActiva().nombre, g.area_negocio, funcionDe(g)].filter(Boolean).join(' · '),
    version: opciones.version || '1.0',
    fecha: fecha(),
    estado: ESTADO[exp.estado] || exp.estado || '—'
  }

  // Gráficos
  // `opciones.imagenes`: gráficos ya capturados (lo usan las pruebas, que no tienen navegador)
  let img = opciones.imagenes || {}
  if (opciones.graficos && !opciones.imagenes) {
    onProgreso?.('Preparando gráficos…')
    try {
      img = await capturarGraficos(res, onProgreso)
    } catch (e) {
      console.error('No se pudieron capturar los gráficos', e)
      img = {}
    }
  }

  // Portada
  let hijosPortada = null
  if (opciones.portada?.modo === 'personalizada' && opciones.portada.url) {
    onProgreso?.('Descargando la portada…')
    const resp = await fetch(opciones.portada.url)
    if (!resp.ok) throw new Error(`No se pudo descargar la portada (${resp.status})`)
    hijosPortada = portadaImagen(new Uint8Array(await resp.arrayBuffer()), d)
  } else if (opciones.portada?.modo === 'defecto') {
    hijosPortada = portadaTexto(d)
  }

  onProgreso?.('Componiendo el documento…')
  const capitulos = []
  const add = (bloque) => { if (capitulos.length) capitulos.push(pageBreak()); capitulos.push(...bloque) }

  if (res.informe?.json) add(capInforme(res.informe.json, res.informe, res, img))
  if (!soloInforme) {
    if (res.captura?.json) add(capCaptura(res.captura.json, res.captura, img))
    if (res.diagnostico?.json) add(capDiagnostico(res.diagnostico.json, res.diagnostico, img))
    if (res.optimizacion?.json) add(capOptimizacion(res.optimizacion.json, res.optimizacion, img))
    if (res.control?.json) add(capControl(res.control.json, res.control))
    if (res.sop?.json) add(capSop(res.sop.json, res.sop))
  }
  if (!capitulos.length) throw new Error('El análisis todavía no tiene resultados que exportar.')

  const indice = soloInforme ? [] : [
    pageBreak(),
    h1('Contenido'),
    new TableOfContents('Contenido', { hyperlink: true, headingStyleRange: '1-3' })
  ]

  const secciones = []
  if (hijosPortada) {
    secciones.push({ properties: { ...PAGE_PROPS }, headers: { default: cabeceraVacia() }, footers: { default: pieVacio() }, children: hijosPortada })
  }
  secciones.push({
    properties: { ...PAGE_PROPS },
    headers: { default: cabecera(d.titulo) },
    footers: { default: pie() },
    children: [...ficha(exp, d), ...indice, pageBreak(), ...capitulos]
  })
  secciones.push({ properties: { ...PAGE_PROPS }, headers: { default: cabeceraVacia() }, footers: { default: pieVacio() }, children: contraportada() })

  const doc = new Document({
    creator: exp.autor || empresaActiva().nombre,
    title: `${d.titulo} - ${d.tipoDoc}`,
    description: `Análisis de proceso generado con Nagare para ${empresaActiva().nombre}`,
    features: { updateFields: true },
    styles: ESTILOS,
    numbering: NUMERACION,
    sections: secciones
  })
  return Packer.toBlob(doc)
}

export function nombreArchivoWord(exp, contenido) {
  const base = (exp.datos?.general?.nombre_proceso || 'analisis-proceso')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9 _-]/g, '').trim().replace(/\s+/g, '_') || 'analisis-proceso'
  return `${base}_${contenido === 'informe' ? 'Informe_ejecutivo' : 'Analisis'}.docx`
}

export function descargarBlob(blob, nombre) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
