import { FORM_GENERAL, FORM_CAPTURA, FORM_DIAGNOSTICO, FORM_OPTIMIZACION } from './formularios'

// Los 6 pasos del asistente. `seccion` = clave en expediente.datos; `ia` = pasos de IA que genera.
export const PASOS = [
  { n: 0, key: 'general', titulo: 'Datos del análisis', corto: 'Datos', seccion: 'general', form: FORM_GENERAL, ia: [] },
  { n: 1, key: 'captura', titulo: 'Capturar proceso', corto: 'Capturar', seccion: 'captura', form: FORM_CAPTURA, ia: ['captura'], descripcion: 'Cuenta cómo se hace hoy el proceso. La IA lo ordena tal cual, sin mejorarlo todavía.' },
  { n: 2, key: 'diagnostico', titulo: 'Diagnosticar', corto: 'Diagnosticar', seccion: 'diagnostico', form: FORM_DIAGNOSTICO, ia: ['diagnostico'], descripcion: 'Cuenta qué falla. La IA busca las causas y ordena las acciones por impacto.' },
  { n: 3, key: 'optimizacion', titulo: 'Optimizar', corto: 'Optimizar', seccion: 'optimizacion', form: FORM_OPTIMIZACION, ia: ['optimizacion'], descripcion: 'Indica qué se puede cambiar y cuánto. La IA diseña el proceso futuro.' },
  { n: 4, key: 'control', titulo: 'Controlar', corto: 'Controlar', seccion: null, form: null, ia: ['control'], descripcion: 'Checklist de control del proceso optimizado. No hace falta rellenar nada.' },
  { n: 5, key: 'salidas', titulo: 'Salidas', corto: 'Salidas', seccion: null, form: null, ia: ['sop', 'informe'], descripcion: 'SOP para quien ejecuta el proceso e informe ejecutivo para la dirección del área.' }
]

// Qué resultados de IA tiene que haber aprobados antes de cada paso de IA
export const REQUISITOS = {
  captura: [],
  diagnostico: ['captura'],
  optimizacion: ['captura', 'diagnostico'],
  control: ['optimizacion'],
  sop: ['optimizacion', 'control'],
  informe: ['captura', 'diagnostico', 'optimizacion']
}

export const ORDEN_IA = ['captura', 'diagnostico', 'optimizacion', 'control', 'sop', 'informe']

export const NOMBRE_IA = {
  captura: 'Proceso actual',
  diagnostico: 'Diagnóstico',
  optimizacion: 'Proceso optimizado',
  control: 'Checklist de control',
  sop: 'SOP',
  informe: 'Informe ejecutivo'
}

export const BOTON_IA = {
  captura: 'Analizar',
  diagnostico: 'Analizar',
  optimizacion: 'Analizar',
  control: 'Generar checklist',
  sop: 'Generar SOP',
  informe: 'Generar informe ejecutivo'
}

// Estado de un paso: pendiente · hecho · aprobado · desactualizado
export function estadoPaso(paso, exp, faltantesFn) {
  if (paso.key === 'general') {
    return faltantesFn(paso.form, exp.datos?.general).length === 0 ? 'aprobado' : 'pendiente'
  }
  const rs = paso.ia.map(k => exp.resultados?.[k])
  if (rs.some(r => r?.desactualizado)) return 'desactualizado'
  if (rs.every(r => r?.aprobado)) return 'aprobado'
  if (rs.some(r => r?.json)) return 'hecho'
  return 'pendiente'
}
