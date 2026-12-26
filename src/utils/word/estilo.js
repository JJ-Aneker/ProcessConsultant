// Estilo de documento Word: el mismo que el Document Generator de TheJTool (api/build-docx.js).
// Son colores y medidas de la plantilla corporativa del .docx, no de la interfaz.
import {
  Paragraph, TextRun, Table, TableRow, TableCell, AlignmentType, HeadingLevel, BorderStyle,
  WidthType, ShadingType, VerticalAlign, SimpleField, PageBreak, Header, Footer, TabStopType,
  ImageRun, LevelFormat
} from 'docx'
import { empresaActiva } from '../../config/empresaActiva'
import { razonSocial } from '../../config/empresaConfig'

export const C = {
  RED: 'C00000',
  DARK: '404040',
  GREY: '7F7F7F',
  LGREY: 'F2F2F2',
  WHITE: 'FFFFFF',
  YELLOW: 'FFF2CC'
}
export const F = { BODY: 'Montserrat', H1: 'Tungsten Reveal EXT', H2: 'Tungsten Reveal EXT' }
export const PAGE_W = 11906
export const PAGE_H = 16838
export const MAR_TOP = 1800
export const MAR_BOT = 1417
export const MAR_LAT = 1701
export const CONTENT_W = PAGE_W - 2 * MAR_LAT

export const PAGE_PROPS = {
  page: {
    size: { width: PAGE_W, height: PAGE_H },
    margin: { top: MAR_TOP, bottom: MAR_BOT, left: MAR_LAT, right: MAR_LAT, header: 708, footer: 708 }
  }
}

// Datos de la empresa activa (src/config/empresaActiva.js)
export const TEXTOS = {
  get contraportada() {
    const e = empresaActiva()
    return { empresa: razonSocial(e), direccion: e.direccion, web: e.web }
  }
}

const bdr = (color = 'CCCCCC') => ({ style: BorderStyle.SINGLE, size: 1, color })
const BDRS = (color = 'CCCCCC') => ({ top: bdr(color), bottom: bdr(color), left: bdr(color), right: bdr(color) })
const CM = { top: 80, bottom: 80, left: 120, right: 120 }

// Títulos en Tungsten: primera letra en mayúscula y el resto en minúscula
export const scTungsten = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '')
const txt = (v) => (v === null || v === undefined ? '' : String(v))

export function p(text, opts = {}) {
  return new Paragraph({
    alignment: opts.center ? AlignmentType.CENTER : opts.left ? AlignmentType.LEFT : AlignmentType.BOTH,
    spacing: { after: opts.sa ?? 120, before: opts.sb || 0, line: 240 },
    indent: opts.indent ? { left: opts.indent } : undefined,
    keepNext: opts.keepNext,
    children: [new TextRun({
      text: txt(text),
      font: opts.font || F.BODY,
      size: opts.size || 18,
      color: opts.color || C.DARK,
      bold: opts.bold || false,
      italics: opts.italic || false
    })]
  })
}

// Párrafo con etiqueta en negrita: «Etiqueta: texto»
export function pEtiqueta(etiqueta, text, opts = {}) {
  return new Paragraph({
    alignment: AlignmentType.BOTH,
    spacing: { after: opts.sa ?? 100, line: 240 },
    children: [
      new TextRun({ text: `${etiqueta}: `, font: F.BODY, size: 18, color: C.DARK, bold: true }),
      new TextRun({ text: txt(text), font: F.BODY, size: 18, color: C.DARK })
    ]
  })
}

export const h1 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  alignment: AlignmentType.LEFT,
  spacing: { before: 400, after: 200 },
  keepNext: true,
  children: [new TextRun({ text: scTungsten(text), font: F.H1, size: 52, color: C.DARK, bold: false })]
})

export const h2 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_2,
  alignment: AlignmentType.LEFT,
  spacing: { before: 320, after: 120 },
  keepNext: true,
  children: [new TextRun({ text: scTungsten(text), font: F.H2, size: 32, color: C.DARK, bold: false })]
})

export const h3 = (text) => new Paragraph({
  heading: HeadingLevel.HEADING_3,
  spacing: { before: 240, after: 100 },
  keepNext: true,
  children: [new TextRun({ text: txt(text), font: F.BODY, size: 22, color: C.DARK, bold: true })]
})

export const b1 = (text) => new Paragraph({
  numbering: { reference: 'bullet-l1', level: 0 },
  spacing: { after: 80, line: 240 },
  children: [new TextRun({ text: txt(text), font: F.BODY, size: 18, color: C.DARK })]
})

export const lista = (items = [], vacio = 'Nada que señalar.') =>
  (items.length ? items.map(b1) : [p(vacio, { italic: true, color: C.GREY })])

export const gap = () => new Paragraph({ spacing: { after: 0 }, children: [] })
export const pageBreak = () => new Paragraph({ spacing: { after: 0 }, children: [new PageBreak()] })

export const hline = () => new Paragraph({
  border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: C.RED } },
  spacing: { after: 320, before: 0 },
  children: []
})

// Nota destacada (fondo amarillo, como las partidas pendientes de TheJTool)
export function nota(text) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    rows: [new TableRow({ children: [new TableCell({
      width: { size: CONTENT_W, type: WidthType.DXA },
      shading: { fill: C.YELLOW, type: ShadingType.CLEAR },
      borders: BDRS('E6D9A8'),
      margins: CM,
      children: [p(text, { sa: 0, size: 16 })]
    })] })]
  })
}

// Bloque destacado con filete rojo a la izquierda (resúmenes, apuesta de IA)
export function destacado(text, titulo) {
  const hijos = []
  if (titulo) hijos.push(p(titulo, { bold: true, sa: 60, color: C.RED }))
  hijos.push(p(text, { sa: 0 }))
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [CONTENT_W],
    rows: [new TableRow({ children: [new TableCell({
      width: { size: CONTENT_W, type: WidthType.DXA },
      shading: { fill: C.LGREY, type: ShadingType.CLEAR },
      borders: { top: bdr(C.LGREY), bottom: bdr(C.LGREY), right: bdr(C.LGREY), left: { style: BorderStyle.SINGLE, size: 24, color: C.RED } },
      margins: { top: 140, bottom: 140, left: 200, right: 200 },
      children: hijos
    })] })]
  })
}

function hdrCell(text, w, opts = {}) {
  return new TableCell({
    width: { size: w, type: WidthType.DXA },
    shading: { fill: C.RED, type: ShadingType.CLEAR },
    borders: BDRS(C.RED),
    margins: CM,
    verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({
      alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 0 },
      children: [new TextRun({ text: txt(text), font: F.BODY, size: 16, color: C.WHITE, bold: true })]
    })]
  })
}

export function cell(text, w, opts = {}) {
  const fill = opts.pending ? C.YELLOW : (opts.alt ? C.LGREY : C.WHITE)
  return new TableCell({
    width: { size: w, type: WidthType.DXA },
    shading: { fill, type: ShadingType.CLEAR },
    borders: BDRS(),
    margins: CM,
    verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({
      alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 0 },
      children: [new TextRun({ text: txt(text), font: F.BODY, size: 16, color: opts.color || C.DARK, bold: opts.bold || false, italics: opts.italic || false })]
    })]
  })
}

// Tabla con cabecera roja y filas alternas. `cols`: [{ titulo, peso, center }]; `filas`: arrays de textos
// o de { text, bold, pending, center, color }.
export function tabla(cols, filas, { vacio = 'Sin datos.' } = {}) {
  if (!filas?.length) return p(vacio, { italic: true, color: C.GREY })
  const total = cols.reduce((s, c) => s + (c.peso || 1), 0)
  const anchos = cols.map(c => Math.round(CONTENT_W * (c.peso || 1) / total))
  anchos[anchos.length - 1] = CONTENT_W - anchos.slice(0, -1).reduce((s, a) => s + a, 0)
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: anchos,
    rows: [
      new TableRow({ tableHeader: true, children: cols.map((c, i) => hdrCell(c.titulo, anchos[i], { center: c.center })) }),
      ...filas.map((f, r) => new TableRow({
        cantSplit: true,
        children: f.map((v, i) => {
          const o = v && typeof v === 'object' ? v : { text: v }
          return cell(o.text, anchos[i], { alt: r % 2 === 1, center: o.center ?? cols[i].center, bold: o.bold, pending: o.pending, color: o.color, italic: o.italic })
        })
      }))
    ]
  })
}

// Tabla de dos columnas «clave / valor» (ficha de documento)
export function tablaClaveValor(filas) {
  const c1 = Math.round(CONTENT_W * 0.32)
  const c2 = CONTENT_W - c1
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: [c1, c2],
    rows: filas.map(([k, v], i) => new TableRow({ children: [
      cell(k, c1, { bold: true, alt: i % 2 === 1 }),
      cell(v, c2, { alt: i % 2 === 1 })
    ] }))
  })
}

// Imagen de un gráfico, ajustada al ancho útil de la página, con pie de foto
const PX_ANCHO = Math.floor(CONTENT_W / 15) // twips → píxeles a 96 ppp
const PX_ALTO = 840

export function imagen(img, pie) {
  if (!img) return []
  const escala = Math.min(1, PX_ANCHO / img.width, PX_ALTO / img.height)
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 60 },
      keepNext: !!pie,
      children: [new ImageRun({
        type: 'png',
        data: img.data,
        transformation: { width: Math.round(img.width * escala), height: Math.round(img.height * escala) },
        altText: pie ? { title: pie, description: pie, name: pie } : undefined
      })]
    }),
    ...(pie ? [new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [new TextRun({ text: pie, font: F.BODY, size: 14, color: C.GREY, italics: true })]
    })] : [])
  ]
}

export function cabecera(titulo) {
  return new Header({
    children: [new Paragraph({
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.RED } },
      spacing: { after: 80 },
      tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W }],
      children: [
        new TextRun({ text: `${empresaActiva().nombre} · Análisis de procesos`, font: F.BODY, size: 14, color: C.GREY }),
        new TextRun({ text: '\t' }),
        new TextRun({ text: titulo || '', font: F.BODY, size: 14, color: C.GREY })
      ]
    })]
  })
}

export function pie() {
  return new Footer({
    children: [new Paragraph({
      border: { top: { style: BorderStyle.SINGLE, size: 4, color: C.RED } },
      spacing: { before: 80 },
      tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W }],
      children: [
        new TextRun({ text: `Confidencial · ${razonSocial(empresaActiva())}`, font: F.BODY, size: 14, color: C.GREY }),
        new TextRun({ text: '\t' }),
        new TextRun({ text: 'Página ', font: F.BODY, size: 14, color: C.GREY }),
        new SimpleField('PAGE', { font: F.BODY, size: 14, color: C.GREY })
      ]
    })]
  })
}

export const cabeceraVacia = () => new Header({ children: [new Paragraph({ spacing: { after: 0 }, children: [] })] })
export const pieVacio = () => new Footer({ children: [new Paragraph({ spacing: { after: 0 }, children: [] })] })

export const ESTILOS = {
  default: { document: { run: { font: F.BODY, size: 18, color: C.DARK } } },
  paragraphStyles: [
    {
      id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
      run: { font: F.H1, size: 52, bold: false, color: C.DARK },
      paragraph: {
        spacing: { before: 400, after: 200 }, outlineLevel: 0,
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.RED, space: 4 } }
      }
    },
    {
      id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
      run: { font: F.H2, size: 32, bold: false, color: C.DARK },
      paragraph: { spacing: { before: 320, after: 120 }, outlineLevel: 1 }
    },
    {
      id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
      run: { font: F.BODY, size: 22, bold: true, color: C.DARK },
      paragraph: { spacing: { before: 240, after: 100 }, outlineLevel: 2 }
    }
  ]
}

export const NUMERACION = {
  config: [{
    reference: 'bullet-l1',
    levels: [{
      level: 0, format: LevelFormat.BULLET, text: '●',
      alignment: AlignmentType.LEFT,
      style: {
        run: { font: 'Arial', color: C.RED, size: 18 },
        paragraph: { indent: { left: 720, hanging: 360 }, spacing: { after: 80 } }
      }
    }]
  }]
}
