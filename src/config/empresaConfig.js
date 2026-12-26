// Configuración de cada empresa (plan multiempresa, fase 3): lo que antes estaba escrito
// para Canon Iberia en las instrucciones de la IA, los formularios, la portada y el Word.
// La comparten el servidor y la web.
//
// - Canon Iberia usa CONFIG_CANON (los valores de siempre, para que sus análisis sigan igual).
// - El resto de empresas parten de CONFIG_GENERICA.
// - Lo guardado en nagare_empresas.config se superpone a la plantilla, campo a campo.
//
// El contexto de la compañía (qué hace, cómo se organiza…) va aparte, en «Contexto de la
// compañía»: esto son solo las listas y los datos fijos.

export const CONFIG_GENERICA = {
  // Una frase para la IA: qué es la empresa. Vacía: solo su nombre.
  descripcion: '',
  // Organización de la que depende (grupo, matriz, sede regional). Vacía si no hay.
  matriz: '',
  // Herramientas de IA aprobadas para uso en la empresa. Vacía: la IA dirá que cualquier
  // herramienta de IA requiere aprobación.
  herramientasIa: '',
  // Lo que la IA debe tener siempre en cuenta de esta empresa (una línea por punto)
  consideraciones: [],
  // Listas de los formularios
  areas: ['Toda la empresa', 'Otra'],
  funciones: ['Administración', 'Finanzas', 'Compras', 'Comercial y ventas', 'Marketing', 'Atención al cliente', 'Operaciones', 'Logística', 'Recursos humanos', 'IT', 'Legal y cumplimiento', 'Calidad', 'Dirección', 'Otra'],
  paises: ['España', 'Portugal', 'Varios'],
  sistemas: ['Excel', 'Email', 'Outlook/Teams', 'ERP', 'CRM', 'SharePoint', 'Herramienta propia', 'Papel', 'Otra'],
  herramientas: ['Microsoft 365 / Teams', 'Power Automate', 'Copilot', 'Otra'],
  // Documento Word: razón social y web del pie (vacías: el nombre de la empresa)
  razonSocial: '',
  direccion: '',
  web: ''
}

export const CONFIG_CANON = {
  descripcion: 'Canon Iberia (Canon España y Canon Portugal), la organización nacional de ventas (NSO) de Canon en la península, dependiente de Canon EMEA',
  matriz: 'EMEA',
  herramientasIa: 'Microsoft Copilot (en Outlook, Teams, Word o Excel)',
  consideraciones: [
    'Ten en cuenta la doble dependencia Iberia / EMEA, las diferencias entre España y Portugal, entre ITCG (B2C) e IPSG (B2B) y el peso del canal de partners.'
  ],
  areas: ['ITCG', 'IPSG', 'Transversal (ambas)'],
  funciones: ['Business Operations', 'Finance', 'Finance · Bid Center', 'RRHH', 'Service', 'Legal y cumplimiento', 'Marketing', 'Ventas', 'Supply chain y logística', 'IT', 'Sostenibilidad', 'Otra'],
  paises: ['España', 'Portugal', 'Ambos'],
  sistemas: ['Excel', 'Email', 'Outlook/Teams', 'SFDC', 'CPQ', 'Oracle R12 (ERP)', 'Oracle MDM', 'Oracle Demantra', 'Therefore', 'uniFLOW', 'SharePoint', 'Herramienta EMEA', 'Papel', 'Otra'],
  herramientas: ['Microsoft 365 / Teams', 'Power Automate', 'Copilot', 'Therefore', 'uniFLOW', 'SFDC', 'CPQ', 'Otra'],
  razonSocial: 'Canon España, S.A.U.',
  direccion: 'Parque Empresarial La Moraleja · Avda de Europa, 6 · 28108 Alcobendas (Madrid)',
  web: 'canon-europe.com  ·  canon.es',
  // Canon conserva sus etiquetas de siempre en los tipos de rol
  interno: 'Interno Canon'
}

const PLANTILLAS = { 'canon-iberia': CONFIG_CANON }

const LISTAS = ['consideraciones', 'areas', 'funciones', 'paises', 'sistemas', 'herramientas']
const TEXTOS = ['descripcion', 'matriz', 'herramientasIa', 'razonSocial', 'direccion', 'web', 'interno']

// Configuración efectiva de una empresa: plantilla + lo guardado (solo campos válidos)
export function configEmpresa(id, nombre, guardada = {}) {
  const base = { ...CONFIG_GENERICA, ...(PLANTILLAS[id] || {}) }
  const g = guardada && typeof guardada === 'object' ? guardada : {}
  for (const k of LISTAS) {
    if (Array.isArray(g[k]) && g[k].every(x => typeof x === 'string')) base[k] = g[k].map(x => x.trim()).filter(Boolean)
  }
  for (const k of TEXTOS) if (typeof g[k] === 'string') base[k] = g[k].trim()
  // Las listas de opciones siempre acaban en «Otra» (salvo países)
  for (const k of ['areas', 'funciones', 'sistemas', 'herramientas']) {
    if (!base[k].includes('Otra')) base[k] = [...base[k], 'Otra']
  }
  return { ...base, nombre: nombre || id }
}

// Plantilla de una empresa (lo que tiene sin haber guardado nada)
export const plantillaEmpresa = (id) => ({ ...CONFIG_GENERICA, ...(PLANTILLAS[id] || {}) })

export const CAMPOS_CONFIG = { textos: TEXTOS, listas: LISTAS }
const MAX_TEXTO = 600
const MAX_ITEM = 120
const MAX_ITEMS = 40

// Lo que se guarda: solo los campos válidos que difieren de la plantilla. Lanza un Error
// con un mensaje para el usuario si algo no es válido.
export function limpiarConfig(id, entrada = {}) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new Error('La configuración no es válida.')
  const base = plantillaEmpresa(id)
  const out = {}
  for (const k of TEXTOS) {
    if (entrada[k] === undefined) continue
    if (typeof entrada[k] !== 'string') throw new Error(`«${k}» tiene que ser un texto.`)
    const v = entrada[k].trim()
    if (v.length > MAX_TEXTO) throw new Error(`«${k}» es demasiado largo (máximo ${MAX_TEXTO} caracteres).`)
    if (v !== (base[k] || '')) out[k] = v
  }
  for (const k of LISTAS) {
    if (entrada[k] === undefined) continue
    if (!Array.isArray(entrada[k]) || !entrada[k].every(x => typeof x === 'string')) throw new Error(`«${k}» tiene que ser una lista de textos.`)
    const v = [...new Set(entrada[k].map(x => x.trim()).filter(Boolean))]
    if (v.length > MAX_ITEMS) throw new Error(`«${k}» tiene demasiados elementos (máximo ${MAX_ITEMS}).`)
    if (v.some(x => x.length > MAX_ITEM)) throw new Error(`Algún elemento de «${k}» es demasiado largo (máximo ${MAX_ITEM} caracteres).`)
    if (k === 'paises' && !v.length) throw new Error('Pon al menos un país.')
    if (JSON.stringify(v) !== JSON.stringify(base[k] || [])) out[k] = v
  }
  return out
}

// Etiquetas derivadas
export const etiquetaMatriz = (cfg) => cfg?.matriz || 'aprobación externa'
export const requiereMatriz = (cfg) => (cfg?.matriz ? `Requiere ${cfg.matriz}` : 'Requiere aprobación externa')
export const razonSocial = (cfg) => cfg?.razonSocial || cfg?.nombre || ''

// Tipos de rol del formulario de captura. El valor interno («interno», «emea»…) es fijo;
// la etiqueta depende de la empresa. Sin matriz, no se ofrece esa opción.
export function tiposRol(cfg) {
  return [
    { valor: 'interno', etiqueta: cfg?.interno || 'Interno' },
    ...(cfg?.matriz ? [{ valor: 'emea', etiqueta: cfg.matriz }] : []),
    { valor: 'partner', etiqueta: 'Partner/canal' },
    { valor: 'cliente', etiqueta: 'Cliente' },
    { valor: 'proveedor', etiqueta: 'Proveedor' }
  ]
}
