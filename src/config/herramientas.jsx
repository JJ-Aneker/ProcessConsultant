import { FileTextOutlined, BugOutlined, ThunderboltOutlined, CheckSquareOutlined } from '@ant-design/icons'
import { FORM_GENERAL, FORM_CAPTURA, FORM_DIAGNOSTICO, FORM_OPTIMIZACION } from './formularios'

// Las 4 herramientas que se pueden usar por separado, cada una con su propio formulario.
// `ia` = paso de IA que genera (mismo resultado que en el análisis completo).

const campo = (form, id) => form.find(f => f.id === id)

// Datos básicos comunes: qué proceso y de qué área
export const FORM_BASICO = FORM_GENERAL.filter(f => ['nombre_proceso', 'area_negocio', 'funcion', 'funcion_otra', 'pais'].includes(f.id))

const PASOS_ACTUALES = { ...campo(FORM_CAPTURA, 'pasos'), label: 'Pasos del proceso tal como se hacen hoy' }

export const HERRAMIENTAS = {
  documentar: {
    key: 'documentar',
    ia: 'captura',
    icon: <FileTextOutlined />,
    titulo: 'Documentar un proceso',
    corto: 'Documentar proceso',
    descripcion: 'Convierte tu explicación, aunque esté desordenada, en el proceso tal como se hace hoy. Señala decisiones mal ubicadas, pasos que sobran y dependencias de una persona.',
    boton: 'Documentar',
    form: FORM_CAPTURA
  },
  diagnostico: {
    key: 'diagnostico',
    ia: 'diagnostico',
    icon: <BugOutlined />,
    titulo: 'Analizar un problema',
    corto: 'Analizar problema',
    descripcion: 'Separa el síntoma de la causa, dice qué parte falla (proceso, rol, decisión o comunicación) y ordena las acciones por impacto.',
    boton: 'Analizar',
    form: [
      { id: 'proceso_descripcion', label: 'Describe brevemente el proceso afectado', type: 'area', required: true, help: 'Qué se hace, quién lo hace y con qué sistemas. No hace falta que sea detallado.' },
      campo(FORM_CAPTURA, 'sistemas'),
      ...FORM_DIAGNOSTICO
    ]
  },
  optimizar: {
    key: 'optimizar',
    ia: 'optimizacion',
    icon: <ThunderboltOutlined />,
    titulo: 'Optimizar un proceso',
    corto: 'Optimizar proceso',
    descripcion: 'Revisa tiempos, pasos manuales y cuellos de botella, y propone el proceso mejorado: mejoras rápidas, mejoras de fondo y qué se puede automatizar.',
    boton: 'Optimizar',
    form: [
      PASOS_ACTUALES,
      campo(FORM_CAPTURA, 'frecuencia'),
      campo(FORM_CAPTURA, 'volumen'),
      { id: 'problemas', label: 'Problemas o cuellos de botella que conoces', type: 'area', required: true, help: 'Qué tarda, dónde se atasca, qué se repite o qué falla.' },
      ...FORM_OPTIMIZACION
    ]
  },
  control: {
    key: 'control',
    ia: 'control',
    icon: <CheckSquareOutlined />,
    titulo: 'Checklist de control',
    corto: 'Checklist de control',
    descripcion: 'Crea una checklist objetiva (sí / no) para comprobar si un proceso, por ejemplo uno ya mejorado, se cumple.',
    boton: 'Generar checklist',
    form: [
      PASOS_ACTUALES,
      { id: 'criterio_exito', label: '¿Cuándo se considera bien hecho?', type: 'texto', placeholder: 'Ej.: «Oferta enviada en menos de 3 días, con tarifa vigente»' },
      { id: 'riesgos', label: '¿Qué errores o riesgos quieres controlar?', type: 'area', required: true },
      { id: 'momento', label: '¿Cuándo se usará la checklist?', type: 'select', required: true, options: ['Durante la ejecución', 'Al terminar cada ejecución', 'En revisiones periódicas o auditorías'] }
    ]
  }
}

export const LISTA_HERRAMIENTAS = Object.values(HERRAMIENTAS)
