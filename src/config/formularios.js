// Formularios de los pasos 0 a 3 (sección 4 de la especificación).
// Tipos: texto · area · select · multi · multitexto (multi + «Otra» con texto) · numero · lista · escala
import { tiposRol } from './empresaConfig.js'

export const FORM_GENERAL = [
  { id: 'nombre_proceso', label: 'Nombre del proceso', type: 'texto', required: true, placeholder: 'Ej.: «Alta de pedidos de partners»' },
  { id: 'area_negocio', label: 'Área de negocio', type: 'select', required: true, options: ['ITCG', 'IPSG', 'Transversal (ambas)'] },
  {
    id: 'funcion', label: 'Función', type: 'select', required: true,
    options: ['Business Operations', 'Finance', 'Finance · Bid Center', 'RRHH', 'Service', 'Legal y cumplimiento', 'Marketing', 'Ventas', 'Supply chain y logística', 'IT', 'Sostenibilidad', 'Otra']
  },
  { id: 'funcion_otra', label: '¿Cuál?', type: 'texto', required: true, showIf: d => d.funcion === 'Otra' },
  { id: 'pais', label: 'País', type: 'select', required: true, options: ['España', 'Portugal', 'Ambos'] },
  { id: 'rol_usuario', label: 'Tu papel en el proceso', type: 'select', required: true, options: ['Responsable del proceso', 'Lo ejecuto', 'Lo superviso', 'Lo recibo (cliente interno)'] },
  {
    id: 'objetivo_analisis', label: '¿Qué quieres conseguir?', type: 'multi', required: true,
    options: ['Documentarlo', 'Reducir tiempo', 'Reducir errores', 'Reducir dependencia de personas', 'Automatizar', 'Preparar para auditoría', 'Formar al equipo']
  }
]

export const FORM_CAPTURA = [
  { id: 'disparador', label: '¿Qué hace que empiece el proceso?', type: 'texto', required: true, placeholder: 'Ej.: «Llega un pedido por email»' },
  { id: 'resultado_final', label: '¿Cuándo se da por terminado?', type: 'texto', required: true, placeholder: 'Ej.: «El pedido está grabado y el partner tiene la confirmación»' },
  {
    id: 'pasos', label: 'Pasos tal como se hacen hoy', type: 'lista', required: true, minRows: 2,
    help: 'Escríbelo como lo harías hoy, aunque esté desordenado.',
    columns: [
      { id: 'paso', label: 'Paso', type: 'texto', required: true, placeholder: 'Qué se hace' },
      { id: 'quien', label: 'Quién', type: 'texto', placeholder: 'Rol' },
      { id: 'sistema', label: 'Sistema o herramienta', type: 'texto', placeholder: 'Ej.: Excel, ERP' },
      { id: 'tiempo_min', label: 'Minutos', type: 'numero', width: 100 }
    ]
  },
  { id: 'descripcion_libre', label: 'Si te resulta más fácil, cuéntalo con tus palabras', type: 'area', help: 'Alternativa o complemento a la tabla de pasos.' },
  {
    id: 'roles', label: 'Roles y equipos que intervienen', type: 'lista', required: true, minRows: 1,
    columns: [
      { id: 'rol', label: 'Rol', type: 'texto', required: true, placeholder: 'Ej.: Gestor de pedidos' },
      { id: 'equipo', label: 'Equipo / área', type: 'texto' },
      { id: 'tipo', label: 'Interno o externo', type: 'select', options: ['Interno Canon', 'EMEA', 'Partner/canal', 'Cliente', 'Proveedor'], width: 170 }
    ]
  },
  {
    id: 'sistemas', label: 'Sistemas y herramientas', type: 'multitexto',
    options: ['Excel', 'Email', 'Outlook/Teams', 'SFDC', 'CPQ', 'Oracle R12 (ERP)', 'Oracle MDM', 'Oracle Demantra', 'Therefore', 'uniFLOW', 'SharePoint', 'Herramienta EMEA', 'Papel', 'Otra']
  },
  { id: 'frecuencia', label: '¿Cada cuánto se ejecuta?', type: 'select', required: true, options: ['Varias veces al día', 'Diaria', 'Semanal', 'Mensual', 'Trimestral', 'Anual', 'Bajo demanda'] },
  { id: 'volumen', label: 'Volumen aproximado por periodo', type: 'texto', placeholder: 'Ej.: «200 pedidos/mes»' },
  { id: 'documentacion', label: '¿Existe documentación del proceso?', type: 'select', required: true, options: ['No', 'Sí, desactualizada', 'Sí, al día'] },
  { id: 'normas_externas', label: '¿Lo condiciona alguna norma o sistema de EMEA, cliente o ley?', type: 'area' }
]

export const FORM_DIAGNOSTICO = [
  { id: 'problemas', label: '¿Qué falla o molesta?', type: 'area', required: true, help: 'Cuéntalo como ocurre, aunque sea con enfado.' },
  { id: 'frecuencia_problema', label: '¿Con qué frecuencia pasa?', type: 'select', required: true, options: ['Siempre', 'A menudo', 'A veces', 'Rara vez'] },
  { id: 'afectados', label: '¿A quién afecta?', type: 'multi', required: true, options: ['Mi equipo', 'Otras áreas', 'Clientes', 'Partners', 'Dirección', 'EMEA'] },
  { id: 'impacto', label: 'Impacto principal', type: 'multi', required: true, options: ['Tiempo', 'Errores', 'Retrasos al cliente', 'Coste', 'Riesgo legal o de cumplimiento', 'Desgaste del equipo'] },
  { id: 'gravedad', label: 'Gravedad', type: 'escala', required: true, help: '1 = molestia · 5 = crítico' },
  { id: 'dependencia_personas', label: '¿Depende de alguien concreto?', type: 'select', required: true, options: ['No', 'Sí, de una persona', 'Sí, de pocas personas'] },
  { id: 'dependencia_detalle', label: '¿De quién y para qué? (rol, no nombre)', type: 'texto', required: true, showIf: d => d.dependencia_personas && d.dependencia_personas !== 'No' },
  { id: 'intentos_previos', label: '¿Qué se ha intentado ya?', type: 'area' },
  { id: 'datos_cuantitativos', label: 'Datos que tengas (tiempos, errores, retrasos)', type: 'area' }
]

export const FORM_OPTIMIZACION = [
  {
    id: 'restricciones', label: '¿Qué NO se puede cambiar?', type: 'multitexto', required: true,
    options: ['Sistemas corporativos', 'Normas EMEA', 'Requisitos legales', 'Contratos con clientes/partners', 'Presupuesto', 'Plantilla', 'Ninguna', 'Otra']
  },
  {
    id: 'herramientas_disponibles', label: 'Herramientas que ya tenemos y podríamos usar', type: 'multitexto',
    options: ['Microsoft 365 / Teams', 'Power Automate', 'Copilot', 'Therefore', 'uniFLOW', 'SFDC', 'CPQ', 'Otra']
  },
  { id: 'ambicion', label: 'Nivel de cambio aceptable', type: 'select', required: true, options: ['Ajustes rápidos', 'Rediseño parcial', 'Rediseño completo'] },
  { id: 'plazo', label: 'Plazo para notar mejoras', type: 'select', required: true, options: ['< 1 mes', '1–3 meses', '3–6 meses', '> 6 meses'] },
  { id: 'prioridad', label: 'Lo más importante a mejorar', type: 'select', required: true, options: ['Tiempo', 'Calidad/errores', 'Coste', 'Control', 'Experiencia del cliente'] },
  { id: 'ideas_usuario', label: '¿Tienes ideas de mejora?', type: 'area' }
]

// ---- Listas de cada empresa ----
// Las opciones de arriba son las de Canon Iberia. En la web, al saber la empresa activa, se
// cambian por las suyas (la app se recarga al cambiar de empresa). El servidor no usa esto:
// calcula las listas de cada petición con configEmpresa (ver server/captura-form.js).
const campoDe = (form, id) => form.find(f => f.id === id)

export function aplicarConfigFormularios(cfg) {
  if (!cfg) return
  const matriz = cfg.matriz
  campoDe(FORM_GENERAL, 'area_negocio').options = cfg.areas
  campoDe(FORM_GENERAL, 'funcion').options = cfg.funciones
  campoDe(FORM_GENERAL, 'pais').options = cfg.paises
  campoDe(FORM_CAPTURA, 'roles').columns.find(c => c.id === 'tipo').options = tiposRol(cfg).map(t => t.etiqueta)
  campoDe(FORM_CAPTURA, 'sistemas').options = cfg.sistemas
  campoDe(FORM_CAPTURA, 'normas_externas').label = matriz
    ? `¿Lo condiciona alguna norma o sistema de ${matriz}, cliente o ley?`
    : '¿Lo condiciona alguna norma interna, de clientes o ley?'
  campoDe(FORM_DIAGNOSTICO, 'afectados').options = ['Mi equipo', 'Otras áreas', 'Clientes', 'Partners', 'Dirección', ...(matriz ? [matriz] : [])]
  campoDe(FORM_OPTIMIZACION, 'restricciones').options = ['Sistemas corporativos', ...(matriz ? [`Normas ${matriz}`] : ['Normas internas']), 'Requisitos legales', 'Contratos con clientes/partners', 'Presupuesto', 'Plantilla', 'Ninguna', 'Otra']
  campoDe(FORM_OPTIMIZACION, 'herramientas_disponibles').options = cfg.herramientas
}

// ---- Validación ----
const vacio = v => v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && v.length === 0)

export function camposVisibles(form, datos) {
  return form.filter(f => !f.showIf || f.showIf(datos || {}))
}

// Devuelve la lista de etiquetas de campos obligatorios sin completar
export function faltantes(form, datos = {}) {
  const out = []
  camposVisibles(form, datos).forEach(f => {
    if (!f.required) return
    const v = datos[f.id]
    if (f.type === 'lista') {
      const reqCols = f.columns.filter(c => c.required).map(c => c.id)
      const filas = (v || []).filter(r => reqCols.every(c => !vacio(r?.[c])))
      if (filas.length < (f.minRows || 1)) out.push(`${f.label} (mínimo ${f.minRows || 1})`)
    } else if (f.type === 'multitexto') {
      const sel = v?.seleccion || []
      if (!sel.length) out.push(f.label)
      else if (sel.includes('Otra') && vacio(v?.otra)) out.push(`${f.label}: indica cuál es «Otra»`)
    } else if (vacio(v)) {
      out.push(f.label)
    }
  })
  return out
}
