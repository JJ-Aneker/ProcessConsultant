// Configuración de la empresa activa en el navegador. La fija App al cargar /api/yo; al
// cambiar de empresa la app se recarga, así que no cambia mientras se usa.
// Solo para la web: el servidor recibe la configuración en cada petición (req.config).
import { configEmpresa } from './empresaConfig.js'
import { aplicarConfigFormularios } from './formularios.js'

let actual = configEmpresa('canon-iberia', 'Canon Iberia')

export function fijarEmpresaActiva(cfg) {
  if (!cfg) return
  actual = cfg
  aplicarConfigFormularios(cfg)
}

export const empresaActiva = () => actual

// Etiquetas de lo que en los datos se llama «emea» (la organización de la que depende la
// empresa). Sin matriz, «aprobación externa».
export const matrizCorta = () => actual.matriz || 'Externa'
export const textoRequiereMatriz = () => (actual.matriz ? `Requiere ${actual.matriz}` : 'Requiere aprobación externa')
export const capaExterna = () => `Externa (${[actual.matriz, 'partners', 'clientes'].filter(Boolean).join(', ')})`
export const etiquetaTipoRol = (valor) => ({
  interno: actual.interno || 'Interno',
  emea: actual.matriz || 'Externo',
  partner: 'Partner / canal',
  cliente: 'Cliente',
  proveedor: 'Proveedor'
}[valor] || valor)
