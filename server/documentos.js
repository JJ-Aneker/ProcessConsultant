// Extracción de texto de documentos que sube el usuario (etapa 1 de la fase 2).
// Todo se hace en memoria: el documento no se guarda en ningún sitio.
import path from 'node:path'
import mammoth from 'mammoth'
import { extractText, getDocumentProxy } from 'unpdf'
import ExcelJS from 'exceljs'
import { htmlAMarkdown } from './htmlAMarkdown.js'

// Vercel admite cuerpos de hasta 4,5 MB
export const MAX_BYTES = 4 * 1024 * 1024
// Texto máximo que se envía a la IA (unas 15 000 palabras)
export const MAX_CARACTERES = 60000
export const EXTENSIONES = ['.docx', '.pdf', '.xlsx', '.txt', '.md', '.csv']

export class DocumentoError extends Error {}

async function deExcel(buffer) {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(buffer)
  const partes = []
  wb.eachSheet(hoja => {
    const filas = []
    hoja.eachRow({ includeEmpty: false }, fila => {
      if (filas.length >= 2000) return
      const celdas = (fila.values || []).slice(1).map(v => {
        if (v == null) return ''
        if (typeof v === 'object') return v.text ?? v.result ?? (v.richText ? v.richText.map(r => r.text).join('') : '')
        return String(v)
      })
      if (celdas.some(c => String(c).trim())) filas.push(celdas.join(' | '))
    })
    if (filas.length) partes.push(`## Hoja: ${hoja.name}\n${filas.join('\n')}`)
  })
  return partes.join('\n\n')
}

// Word: se convierte a Markdown para conservar títulos, listas y tablas. Las imágenes no
// se envían (quedan como «[Imagen]», para que la IA sepa que ahí había, p. ej., un diagrama).
// Los estilos Título/Subtítulo (también con su nombre en español) cuentan como títulos.
const MAPA_ESTILOS = [
  "p[style-name='Title'] => h1:fresh",
  "p[style-name='Título'] => h1:fresh",
  "p[style-name='Subtitle'] => h2:fresh",
  "p[style-name='Subtítulo'] => h2:fresh"
]

async function deWord(buffer) {
  try {
    const { value: html } = await mammoth.convertToHtml({ buffer }, {
      styleMap: MAPA_ESTILOS,
      convertImage: mammoth.images.imgElement(() => Promise.resolve({ src: '' }))
    })
    const md = htmlAMarkdown(html)
    if (md.trim().length >= 40) return md
  } catch {
    // Si la conversión con estructura falla, se usa el texto plano
  }
  return (await mammoth.extractRawText({ buffer })).value
}

async function dePdf(buffer) {
  const pdf = await getDocumentProxy(new Uint8Array(buffer))
  const { text } = await extractText(pdf, { mergePages: true })
  return Array.isArray(text) ? text.join('\n') : text
}

const limpiar = (t) => String(t || '')
  .replace(/\r\n?/g, '\n')
  .replace(/[ \t]+\n/g, '\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim()

/** Devuelve { texto, caracteres, recortado } o lanza DocumentoError con un mensaje para el usuario. */
export async function extraerTexto(buffer, nombre) {
  const ext = path.extname(nombre || '').toLowerCase()
  if (!EXTENSIONES.includes(ext)) {
    throw new DocumentoError(`Formato no admitido (${ext || 'sin extensión'}). Sube un Word (.docx), PDF, Excel (.xlsx) o texto.`)
  }
  if (!buffer?.length) throw new DocumentoError('El archivo está vacío.')
  if (buffer.length > MAX_BYTES) throw new DocumentoError('El archivo pasa de 4 MB. Sube solo la parte que describe el proceso.')

  let bruto
  try {
    if (ext === '.docx') bruto = await deWord(buffer)
    else if (ext === '.pdf') bruto = await dePdf(buffer)
    else if (ext === '.xlsx') bruto = await deExcel(buffer)
    else bruto = buffer.toString('utf8')
  } catch (e) {
    throw new DocumentoError(`No se ha podido leer el archivo. Comprueba que no está dañado ni protegido con contraseña. (${e.message})`)
  }

  const texto = limpiar(bruto)
  if (texto.length < 40) {
    throw new DocumentoError(ext === '.pdf'
      ? 'No se ha encontrado texto en el PDF. Si es un documento escaneado, súbelo en Word o copia el texto.'
      : 'El documento apenas tiene texto.')
  }
  const recortado = texto.length > MAX_CARACTERES
  return { texto: recortado ? texto.slice(0, MAX_CARACTERES) : texto, caracteres: texto.length, recortado }
}
