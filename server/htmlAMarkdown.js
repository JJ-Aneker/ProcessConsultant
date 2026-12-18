// Convierte el HTML sencillo que genera mammoth a partir de un Word (.docx) en Markdown,
// para que la IA reciba la estructura del documento: títulos, listas (también anidadas y
// numeradas) y tablas. No pretende ser un conversor general de HTML: solo cubre las
// etiquetas que produce mammoth (h1–h6, p, ul/ol/li, table/tr/td/th, strong, em, a, br, img).

const VACIAS = new Set(['br', 'img', 'hr'])
const BLOQUES = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'table', 'blockquote', 'hr'])

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const decodificar = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') {
    const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
    return Number.isFinite(n) ? String.fromCodePoint(n) : m
  }
  return ENTIDADES[e.toLowerCase()] ?? m
})

const atributo = (attrs, nombre) => {
  const m = new RegExp(`${nombre}\\s*=\\s*"([^"]*)"`, 'i').exec(attrs || '')
  return m ? decodificar(m[1]) : ''
}

// HTML → árbol { tag, attrs, children } con nodos de texto { text }
function analizar(html) {
  const raiz = { tag: '#root', children: [] }
  const pila = [raiz]
  const re = /<(\/?)([a-z][a-z0-9]*)([^>]*?)(\/?)>|([^<]+)/gi
  let m
  while ((m = re.exec(html))) {
    const actual = pila[pila.length - 1]
    if (m[5] !== undefined) {
      actual.children.push({ text: decodificar(m[5]) })
      continue
    }
    const [, cierre, tagRaw, attrs, autocierre] = m
    const tag = tagRaw.toLowerCase()
    if (cierre) {
      // Cierra hasta la etiqueta correspondiente (tolera HTML mal anidado)
      const i = pila.map(n => n.tag).lastIndexOf(tag)
      if (i > 0) pila.length = i
      continue
    }
    const nodo = { tag, attrs, children: [] }
    actual.children.push(nodo)
    if (!VACIAS.has(tag) && !autocierre) pila.push(nodo)
  }
  return raiz
}

const espacios = (s) => s.replace(/[ \t\u00a0]+/g, ' ')

// Texto en línea de un nodo; enTabla: sin saltos de línea y con | escapado
function enLinea(nodo, enTabla = false) {
  if (nodo.text !== undefined) return espacios(nodo.text)
  const dentro = () => nodo.children.map(h => enLinea(h, enTabla)).join('')
  switch (nodo.tag) {
    case 'br': return enTabla ? ' / ' : '\n'
    case 'img': return '[Imagen]'
    case 'strong': case 'b': { const t = dentro(); return t.trim() ? `**${t.trim()}**` : t }
    case 'em': case 'i': { const t = dentro(); return t.trim() ? `*${t.trim()}*` : t }
    case 'a': {
      const t = dentro(); const href = atributo(nodo.attrs, 'href')
      return /^https?:\/\//i.test(href) && t.trim() && t.trim() !== href ? `[${t.trim()}](${href})` : t
    }
    default:
      // Párrafos dentro de celdas o de elementos de lista: se unen en la misma línea
      if (BLOQUES.has(nodo.tag)) return ' ' + dentro().trim() + ' '
      return dentro()
  }
}

const limpiarLinea = (s) => s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim()

function lista(nodo, nivel) {
  const ordenada = nodo.tag === 'ol'
  let n = 0
  const lineas = []
  for (const li of nodo.children.filter(h => h.tag === 'li')) {
    n += 1
    const anidadas = li.children.filter(h => h.tag === 'ul' || h.tag === 'ol')
    const texto = limpiarLinea(li.children.filter(h => !anidadas.includes(h)).map(h => enLinea(h)).join(''))
      .replace(/\n/g, ' ')
    lineas.push(`${'  '.repeat(nivel)}${ordenada ? `${n}.` : '-'} ${texto}`)
    for (const sub of anidadas) lineas.push(lista(sub, nivel + 1))
  }
  return lineas.join('\n')
}

function tabla(nodo) {
  const filas = []
  const recorrer = (n) => {
    for (const h of n.children || []) {
      if (h.tag === 'tr') filas.push(h)
      else if (h.children) recorrer(h)
    }
  }
  recorrer(nodo)
  const celdas = filas.map(tr => tr.children
    .filter(c => c.tag === 'td' || c.tag === 'th')
    .flatMap(c => {
      const texto = limpiarLinea(enLinea(c, true)).replace(/\n/g, ' ').replace(/\|/g, '\\|')
      const span = Math.max(1, Math.min(20, parseInt(atributo(c.attrs, 'colspan'), 10) || 1))
      return [texto, ...Array(span - 1).fill('')]
    }))
    .filter(f => f.some(c => c))
  if (!celdas.length) return ''
  const columnas = Math.max(...celdas.map(f => f.length))
  const fila = (f) => `| ${[...f, ...Array(columnas - f.length).fill('')].join(' | ')} |`
  return [fila(celdas[0]), `| ${Array(columnas).fill('---').join(' | ')} |`, ...celdas.slice(1).map(fila)].join('\n')
}

function bloques(nodo) {
  const salida = []
  let enCurso = '' // texto suelto entre bloques
  const volcar = () => { const t = limpiarLinea(enCurso); if (t) salida.push(t); enCurso = '' }
  for (const h of nodo.children) {
    if (h.text !== undefined || !BLOQUES.has(h.tag)) {
      if (h.tag && h.children?.some(c => c.tag && BLOQUES.has(c.tag))) { volcar(); salida.push(...bloques(h)); continue }
      enCurso += enLinea(h)
      continue
    }
    volcar()
    const nivel = /^h([1-6])$/.exec(h.tag)
    if (nivel) { const t = limpiarLinea(enLinea(h)).replace(/\n/g, ' '); if (t) salida.push(`${'#'.repeat(Number(nivel[1]))} ${t}`) }
    else if (h.tag === 'p') { const t = limpiarLinea(enLinea(h)); if (t) salida.push(t) }
    else if (h.tag === 'ul' || h.tag === 'ol') { const t = lista(h, 0); if (t.trim()) salida.push(t) }
    else if (h.tag === 'table') { const t = tabla(h); if (t) salida.push(t) }
    else if (h.tag === 'blockquote') { const t = bloques(h).join('\n\n'); if (t) salida.push(t.split('\n').map(l => `> ${l}`).join('\n')) }
    else if (h.tag === 'hr') salida.push('---')
  }
  volcar()
  return salida
}

export function htmlAMarkdown(html) {
  return bloques(analizar(String(html || ''))).join('\n\n')
}
