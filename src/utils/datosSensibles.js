// Detección de datos personales en texto antes de enviarlo a la IA.
// Lo usan el navegador (avisos en vivo) y el servidor. Sin dependencias.
// No detecta nombres de personas: eso lo revisa el usuario (se le avisa siempre).

const digitos = (s) => s.replace(/\D/g, '').length

const PATRONES = [
  {
    tipo: 'email',
    etiqueta: 'correos electrónicos',
    re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    sustituto: '[EMAIL]'
  },
  {
    tipo: 'iban',
    etiqueta: 'cuentas bancarias (IBAN)',
    re: /\b(?:ES|PT)\d{2}(?:[ ]?[A-Z0-9]{4}){4,6}(?:[ ]?[A-Z0-9]{1,4})?\b/g,
    sustituto: '[IBAN]'
  },
  {
    tipo: 'tarjeta',
    etiqueta: 'números de tarjeta',
    re: /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g,
    sustituto: '[TARJETA]'
  },
  {
    // DNI y NIE con su letra de control (sin I, Ñ, O ni U)
    tipo: 'dni',
    etiqueta: 'DNI o NIE',
    re: /\b(?:\d{8}|[XYZ]\d{7})-?[A-HJ-NP-TV-Z]\b/g,
    sustituto: '[DNI]'
  },
  {
    // Teléfonos de España y Portugal (9 cifras, con o sin prefijo). Un NIF portugués
    // también tiene 9 cifras: se avisa igual.
    tipo: 'telefono',
    etiqueta: 'teléfonos o NIF',
    re: /(?:(?:\+|\b00)(?:34|351)[ .-]?)?\b[26789]\d{2}(?:[ .-]?\d{2,3}){2,3}\b/g,
    valido: (m) => {
      const n = digitos(m)
      return n === 9 || n === 11 || n === 12 || n === 13 || n === 14
    },
    sustituto: '[TELÉFONO]'
  }
]

function enmascarar(tipo, m) {
  if (tipo === 'email') {
    const [u, d] = m.split('@')
    return `${u.slice(0, 2)}***@${d}`
  }
  const limpio = m.replace(/\s/g, '')
  return `${limpio.slice(0, 2)}***${limpio.slice(-2)}`
}

// Recorre los patrones en orden; lo que ya se ha detectado no se vuelve a contar
function coincidencias(texto) {
  const out = []
  let resto = String(texto || '')
  for (const p of PATRONES) {
    const encontrados = []
    resto = resto.replace(p.re, (m) => {
      if (p.valido && !p.valido(m)) return m
      encontrados.push(m)
      return ' '.repeat(m.length)
    })
    if (encontrados.length) out.push({ patron: p, encontrados })
  }
  return out
}

/** Devuelve [{ tipo, etiqueta, n, ejemplos }] con los datos personales encontrados. */
export function detectarDatosSensibles(texto) {
  return coincidencias(texto).map(({ patron, encontrados }) => ({
    tipo: patron.tipo,
    etiqueta: patron.etiqueta,
    n: encontrados.length,
    ejemplos: [...new Set(encontrados)].slice(0, 3).map(m => enmascarar(patron.tipo, m))
  }))
}

/** Sustituye los datos personales por marcadores ([EMAIL], [TELÉFONO]…). */
export function anonimizar(texto) {
  let out = String(texto || '')
  for (const p of PATRONES) {
    out = out.replace(p.re, (m) => (p.valido && !p.valido(m) ? m : p.sustituto))
  }
  return out
}

/** Frase corta para un aviso: «correos electrónicos (2) y teléfonos o NIF (1)». */
export function resumenAvisos(avisos) {
  const partes = avisos.map(a => `${a.etiqueta} (${a.n})`)
  if (partes.length <= 1) return partes.join('')
  return `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
}
