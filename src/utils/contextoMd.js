// Contexto de compañía: secciones <-> Markdown. Lo usan el backend (lo que se envía a la IA),
// el script de importación y la pantalla «Contexto de la compañía» (contador y descarga).
//
// Formato de una sección:
//   { id, titulo, tipo: 'texto', contenido }
//   { id, titulo, tipo: 'tabla', columnas: [], filas: [[]], intro?, nota? }
// «intro» es el texto que va antes de la tabla y «nota» el que va después.

export const LIMITE_POR_DEFECTO = 30000
export const tokensAprox = (caracteres) => Math.round(caracteres / 4)

const ETIQUETA = /<\/?\s*contexto_empresa\s*>/gi

// Quita cualquier etiqueta <contexto_empresa> para que el contenido no pueda cerrarla
export const sanear = (texto) => String(texto ?? '').replace(ETIQUETA, '')

export function slug(texto) {
  return String(texto || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'seccion'
}

// Id único entre los ya usados
export function idUnico(base, usados) {
  let id = slug(base), n = 2
  while (usados.has(id)) id = `${slug(base)}-${n++}`
  usados.add(id)
  return id
}

// ---- Componer ----

const celda = (v) => sanear(v).replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim()

export function tablaMarkdown(columnas = [], filas = []) {
  const n = columnas.length
  const linea = (cs) => `| ${cs.map(celda).join(' | ')} |`
  return [
    linea(columnas),
    `| ${columnas.map(() => '---').join(' | ')} |`,
    ...filas.map(f => linea(Array.from({ length: n }, (_, i) => f?.[i] ?? '')))
  ].join('\n')
}

export function seccionMarkdown(s) {
  const partes = [`## ${sanear(s.titulo).replace(/\r?\n/g, ' ').trim()}`]
  const txt = (t) => { const v = sanear(t).trim(); if (v) partes.push(v) }
  if (s.tipo === 'tabla') {
    txt(s.intro)
    if (s.columnas?.length) partes.push(tablaMarkdown(s.columnas, s.filas || []))
    txt(s.nota)
  } else {
    txt(s.contenido)
  }
  return partes.join('\n\n')
}

export const componerMarkdown = (secciones = []) =>
  (secciones || []).map(seccionMarkdown).join('\n\n') + '\n'

export function medir(secciones, limite = LIMITE_POR_DEFECTO) {
  const caracteres = componerMarkdown(secciones).length
  return { caracteres, tokens: tokensAprox(caracteres), limite }
}

// ---- Trocear un Markdown en secciones ----

const esFilaTabla = (l) => /^\s*\|.*\|\s*$/.test(l)
const esSeparador = (l) => /^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/.test(l)

function celdas(linea) {
  const interior = linea.trim().replace(/^\|/, '').replace(/\|$/, '')
  return interior.split(/(?<!\\)\|/).map(c => c.replace(/\\\|/g, '|').trim())
}

// Separa el cuerpo de una sección en bloques de texto y de tabla, en orden
function bloques(lineas) {
  const out = []
  let texto = []
  const cerrarTexto = () => { out.push({ tipo: 'texto', texto: texto.join('\n').trim() }); texto = [] }
  for (let i = 0; i < lineas.length; i++) {
    if (esFilaTabla(lineas[i]) && esSeparador(lineas[i + 1] || '')) {
      cerrarTexto()
      const columnas = celdas(lineas[i])
      const filas = []
      i += 2
      while (i < lineas.length && esFilaTabla(lineas[i])) {
        const f = celdas(lineas[i])
        filas.push(Array.from({ length: columnas.length }, (_, k) => f[k] ?? ''))
        i++
      }
      i--
      out.push({ tipo: 'tabla', columnas, filas })
    } else {
      texto.push(lineas[i])
    }
  }
  cerrarTexto()
  return out
}

// Lo que hay antes del primer «## » es la «Introducción» (sin el título «# » ni comentarios HTML).
// Una sección con tablas se convierte en una sección de tipo tabla por cada tabla.
export function parsearMarkdown(md) {
  const limpio = String(md || '').replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '')
  const trozos = []
  let actual = { titulo: 'Introducción', lineas: [] }
  for (const l of limpio.split('\n')) {
    const m = /^##\s+(.+?)\s*#*\s*$/.exec(l)
    if (m && !l.startsWith('###')) { trozos.push(actual); actual = { titulo: m[1], lineas: [] } }
    else if (!(trozos.length === 0 && /^#\s/.test(l))) actual.lineas.push(l)
  }
  trozos.push(actual)

  const usados = new Set()
  const secciones = []
  for (const t of trozos) {
    const bs = bloques(t.lineas)
    const tablas = bs.filter(b => b.tipo === 'tabla')
    if (!tablas.length) {
      const contenido = bs.map(b => b.texto).filter(Boolean).join('\n\n')
      if (!contenido && t.titulo === 'Introducción') continue
      secciones.push({ id: idUnico(t.titulo, usados), titulo: t.titulo, tipo: 'texto', contenido })
      continue
    }
    // Cada tabla con el texto que la precede; el texto final va en la nota de la última
    let previo = [], n = 0
    const nuevas = []
    for (const b of bs) {
      if (b.tipo === 'texto') { if (b.texto) previo.push(b.texto); continue }
      n++
      const titulo = tablas.length > 1 && n > 1 ? `${t.titulo} (${n})` : t.titulo
      nuevas.push({ id: idUnico(titulo, usados), titulo, tipo: 'tabla', intro: previo.join('\n\n'), columnas: b.columnas, filas: b.filas, nota: '' })
      previo = []
    }
    nuevas[nuevas.length - 1].nota = previo.join('\n\n')
    secciones.push(...nuevas)
  }
  return secciones
}

// ---- Validación (la usan el backend al guardar y el editor antes de enviar) ----
// Devuelve la lista de errores (vacía si es válida) y las secciones normalizadas.
export function validarSecciones(secciones) {
  const errores = []
  if (!Array.isArray(secciones) || !secciones.length) return { errores: ['El contexto tiene que tener al menos una sección.'], secciones: [] }
  if (secciones.length > 80) errores.push('Hay demasiadas secciones (máximo 80).')
  const ids = new Set()
  const str = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v))
  const norm = secciones.map((s, i) => {
    const n = i + 1
    if (!s || typeof s !== 'object') { errores.push(`La sección ${n} no es válida.`); return null }
    const id = str(s.id).trim()
    const titulo = str(s.titulo).trim()
    if (!id || !/^[a-z0-9-]{1,60}$/.test(id)) errores.push(`La sección ${n} no tiene un identificador válido.`)
    else if (ids.has(id)) errores.push(`El identificador «${id}» está repetido.`)
    ids.add(id)
    if (!titulo) errores.push(`La sección ${n} no tiene título.`)
    if (titulo.length > 120) errores.push(`El título de la sección ${n} es demasiado largo.`)
    if (s.tipo === 'texto') return { id, titulo, tipo: 'texto', contenido: str(s.contenido) }
    if (s.tipo !== 'tabla') { errores.push(`La sección «${titulo || n}» tiene un tipo desconocido.`); return null }
    const columnas = Array.isArray(s.columnas) ? s.columnas.map(str) : []
    if (!columnas.length) errores.push(`La tabla «${titulo || n}» no tiene columnas.`)
    if (columnas.length > 12) errores.push(`La tabla «${titulo || n}» tiene demasiadas columnas (máximo 12).`)
    const filas = Array.isArray(s.filas) ? s.filas : []
    filas.forEach((f, k) => {
      if (!Array.isArray(f) || f.length !== columnas.length) errores.push(`En «${titulo || n}», la fila ${k + 1} no tiene ${columnas.length} columnas.`)
    })
    return {
      id, titulo, tipo: 'tabla', columnas,
      filas: filas.filter(Array.isArray).map(f => f.map(str)),
      intro: str(s.intro), nota: str(s.nota)
    }
  })
  return { errores, secciones: norm.filter(Boolean) }
}

// Qué secciones cambian entre dos versiones (para el historial)
export function diferencias(antes = [], despues = []) {
  const clave = (s) => JSON.stringify(s)
  const a = new Map(antes.map(s => [s.id, s]))
  const d = new Map(despues.map(s => [s.id, s]))
  const out = {}
  for (const [id, s] of d) out[id] = !a.has(id) ? 'nueva' : clave(a.get(id)) !== clave(s) ? 'cambiada' : 'igual'
  for (const id of a.keys()) if (!d.has(id)) out[id] = 'quitada'
  return out
}
