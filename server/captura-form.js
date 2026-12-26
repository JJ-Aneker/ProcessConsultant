// Conversión entre los «campos» que devuelve la IA (asistente de entrada) y los datos del
// formulario de captura. Frecuencia y documentación son iguales para todas las empresas y
// salen del propio formulario; los tipos de rol y los sistemas, de la configuración de la
// empresa activa (cfg, ver src/config/empresaConfig.js).
import { FORM_CAPTURA } from '../src/config/formularios.js'
import { tiposRol, CONFIG_CANON } from '../src/config/empresaConfig.js'

const campo = (id) => FORM_CAPTURA.find(f => f.id === id)
const OPC_FRECUENCIA = campo('frecuencia').options
const OPC_DOCUMENTACION = campo('documentacion').options

// Comunes a todas las empresas (las usa el esquema de respuesta de la IA)
export const OPCIONES = { frecuencia: OPC_FRECUENCIA, documentacion: OPC_DOCUMENTACION }

// Listas de una empresa
export const opcionesDe = (cfg = CONFIG_CANON) => ({
  ...OPCIONES,
  tipo_rol: tiposRol(cfg).map(t => t.etiqueta),
  sistemas: (cfg.sistemas || []).filter(o => o !== 'Otra')
})

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

// Nombres habituales → opción del formulario
const ALIAS_SISTEMAS = [
  [/^(e-?mail|correo)/, 'Email'],
  [/outlook|teams/, 'Outlook/Teams'],
  [/salesforce|sfdc/, 'SFDC'],
  [/^cpq/, 'CPQ'],
  [/oracle|erp|r12/, 'Oracle R12 (ERP)'],
  [/therefore/, 'Therefore'],
  [/uniflow/, 'uniFLOW'],
  [/sharepoint/, 'SharePoint'],
  [/excel/, 'Excel'],
  [/papel|impres/, 'Papel'],
  [/emea/, 'Herramienta EMEA'],
  [/erp|sap|navision|dynamics|oracle/, 'ERP'],
  [/crm|hubspot|salesforce|sfdc/, 'CRM']
]

// Solo se usa un alias si su opción existe en la lista de la empresa
function sistemaOpcion(nombre, opciones) {
  const n = norm(nombre)
  const exacta = opciones.find(o => norm(o) === n)
  if (exacta) return exacta
  const alias = ALIAS_SISTEMAS.find(([re, o]) => re.test(n) && opciones.includes(o))
  return alias ? alias[1] : null
}

const texto = (v) => (typeof v === 'string' ? v.trim() : '')
const enLista = (v, opciones) => (opciones.includes(v) ? v : undefined)

/** Campos de la IA → datos del formulario de captura (solo lo que trae contenido). */
export function aFormulario(c = {}, cfg) {
  const opc = opcionesDe(cfg)
  const out = {}
  if (texto(c.disparador)) out.disparador = texto(c.disparador)
  if (texto(c.resultado_final)) out.resultado_final = texto(c.resultado_final)

  const pasos = (c.pasos || [])
    .filter(p => texto(p?.paso))
    .map(p => ({
      paso: texto(p.paso),
      quien: texto(p.quien) || undefined,
      sistema: texto(p.sistema) || undefined,
      tiempo_min: typeof p.tiempo_min === 'number' && p.tiempo_min >= 0 ? p.tiempo_min : undefined
    }))
  if (pasos.length) out.pasos = pasos

  const roles = (c.roles || [])
    .filter(r => texto(r?.rol))
    .map(r => ({ rol: texto(r.rol), equipo: texto(r.equipo) || undefined, tipo: enLista(r.tipo, opc.tipo_rol) }))
  if (roles.length) out.roles = roles

  const seleccion = new Set()
  const otras = []
  for (const s of c.sistemas || []) {
    if (!texto(s)) continue
    const o = sistemaOpcion(s, opc.sistemas)
    if (o) seleccion.add(o)
    else otras.push(texto(s))
  }
  if (otras.length) seleccion.add('Otra')
  if (seleccion.size) out.sistemas = { seleccion: [...seleccion], ...(otras.length ? { otra: [...new Set(otras)].join(', ') } : {}) }

  const frecuencia = enLista(c.frecuencia, OPC_FRECUENCIA)
  if (frecuencia) out.frecuencia = frecuencia
  if (texto(c.volumen)) out.volumen = texto(c.volumen)
  const documentacion = enLista(c.documentacion, OPC_DOCUMENTACION)
  if (documentacion) out.documentacion = documentacion
  if (texto(c.normas_externas)) out.normas_externas = texto(c.normas_externas)
  if (texto(c.notas)) out.descripcion_libre = texto(c.notas)
  return out
}

/** Datos del formulario → campos de la IA (para darle el estado actual en la entrevista). */
export function deFormulario(d = {}) {
  const sel = d.sistemas?.seleccion || []
  return {
    disparador: d.disparador || '',
    resultado_final: d.resultado_final || '',
    pasos: (d.pasos || []).filter(p => p?.paso).map(p => ({ paso: p.paso, quien: p.quien || '', sistema: p.sistema || '', tiempo_min: p.tiempo_min ?? null })),
    roles: (d.roles || []).filter(r => r?.rol).map(r => ({ rol: r.rol, equipo: r.equipo || '', tipo: r.tipo || '' })),
    sistemas: [...sel.filter(s => s !== 'Otra'), ...(sel.includes('Otra') && d.sistemas?.otra ? d.sistemas.otra.split(',').map(s => s.trim()).filter(Boolean) : [])],
    frecuencia: d.frecuencia || '',
    volumen: d.volumen || '',
    documentacion: d.documentacion || '',
    normas_externas: d.normas_externas || '',
    notas: d.descripcion_libre || ''
  }
}
