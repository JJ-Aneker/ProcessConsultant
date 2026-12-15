// Datos de ejemplo para crear un análisis ya relleno.
// Ficticios pero realistas. Los valores de las listas coinciden con src/config/formularios.js.

export const EJEMPLOS = {
  'preparar-oferta': {
    general: {
      nombre_proceso: 'Preparar oferta a cliente',
      area_negocio: 'IPSG',
      funcion: 'Ventas',
      pais: 'España',
      rol_usuario: 'Responsable del proceso',
      objetivo_analisis: ['Reducir tiempo', 'Reducir errores', 'Reducir dependencia de personas', 'Documentarlo']
    },
    captura: {
      disparador: 'El comercial recibe una petición de oferta del cliente (email, llamada o licitación privada) para equipos de producción o impresión de gran formato.',
      resultado_final: 'El cliente tiene la oferta firmada por Canon en PDF y la oportunidad está actualizada en SFDC. Si el cliente acepta, la venta pasa a CPQ con producto y precio aprobados, y Business Operations da de alta el pedido en Oracle R12 para facturarlo.',
      pasos: [
        { paso: 'Registrar la oportunidad en SFDC', quien: 'Comercial', sistema: 'SFDC', tiempo_min: 15 },
        { paso: 'Pedir a preventa la configuración técnica del equipo (modelo, accesorios, software)', quien: 'Comercial', sistema: 'Email', tiempo_min: 10 },
        { paso: 'Hacer la configuración y calcular la producción mensual estimada', quien: 'Preventa', sistema: 'Excel', tiempo_min: 120 },
        { paso: 'Calcular precio de equipo, servicio (clic) y financiación', quien: 'Comercial', sistema: 'Excel de pricing', tiempo_min: 90 },
        { paso: 'Si el descuento supera lo permitido, pedir aprobación al jefe de ventas', quien: 'Comercial', sistema: 'Email', tiempo_min: 30 },
        { paso: 'Si es una operación Tender, el jefe de ventas la pasa a Bid Center, que pide a EMEA la ayuda económica (fondos Tender)', quien: 'Bid Center', sistema: 'Herramienta EMEA', tiempo_min: 45 },
        { paso: 'Pedir a Finance la cuota de renting si el cliente quiere financiación', quien: 'Comercial', sistema: 'Email', tiempo_min: 20 },
        { paso: 'Redactar la oferta en la plantilla de Word copiando precios y textos', quien: 'Comercial', sistema: 'Word', tiempo_min: 60 },
        { paso: 'Revisar condiciones especiales con Legal si el cliente pide cambios en el contrato', quien: 'Legal', sistema: 'Email', tiempo_min: 60 },
        { paso: 'Firmar la oferta, convertir a PDF y enviarla al cliente', quien: 'Jefe de ventas', sistema: 'Outlook/Teams', tiempo_min: 15 },
        { paso: 'Actualizar la oportunidad en SFDC', quien: 'Comercial', sistema: 'SFDC', tiempo_min: 10 },
        { paso: 'Si el cliente acepta, ganar la oportunidad en SFDC y transferirla a CPQ', quien: 'Comercial', sistema: 'SFDC / CPQ', tiempo_min: 20 },
        { paso: 'Aprobar producto y precio en CPQ', quien: 'Sales Administration', sistema: 'CPQ', tiempo_min: 30 },
        { paso: 'Dar de alta el pedido en el ERP para su facturación', quien: 'Business Operations', sistema: 'Oracle R12', tiempo_min: 20 }
      ],
      descripcion_libre: 'Cada comercial tiene su propia versión del Excel de pricing y algunos usan tarifas antiguas. Preventa solo tiene dos personas para toda España y se forma cola. La plantilla de Word no está actualizada con la nueva imagen de marca y las condiciones de servicio cambian según quién la prepare. Cuando hay que ir a EMEA la respuesta puede tardar una semana y el comercial no sabe en qué estado está. Muchas veces el cliente pide cambios y se repite todo el ciclo. Cuando la oferta se gana, en CPQ a veces se rechaza el precio porque no coincide con lo ofertado y hay que corregir la oferta.',
      roles: [
        { rol: 'Comercial', equipo: 'Ventas IPSG', tipo: 'Interno Canon' },
        { rol: 'Preventa', equipo: 'Preventa IPSG', tipo: 'Interno Canon' },
        { rol: 'Jefe de ventas', equipo: 'Ventas IPSG', tipo: 'Interno Canon' },
        { rol: 'Analista de Finance', equipo: 'Finance', tipo: 'Interno Canon' },
        { rol: 'Abogado', equipo: 'Legal y cumplimiento', tipo: 'Interno Canon' },
        { rol: 'Gestor de Bid Center', equipo: 'Finance · Bid Center', tipo: 'Interno Canon' },
        { rol: 'Aprobador de fondos Tender', equipo: 'EMEA', tipo: 'EMEA' },
        { rol: 'Sales Administration', equipo: 'Ventas IPSG', tipo: 'Interno Canon' },
        { rol: 'Gestor de Business Operations', equipo: 'Business Operations', tipo: 'Interno Canon' },
        { rol: 'Cliente', equipo: 'Compras / Producción del cliente', tipo: 'Cliente' }
      ],
      sistemas: { seleccion: ['Excel', 'Email', 'Outlook/Teams', 'SFDC', 'CPQ', 'Oracle R12 (ERP)', 'Herramienta EMEA', 'Otra'], otra: 'Word (plantilla de oferta)' },
      frecuencia: 'Varias veces al día',
      volumen: 'Unas 60 ofertas al mes en España, de las que unas 15 necesitan aprobación de descuento',
      documentacion: 'Sí, desactualizada',
      normas_externas: 'La política de descuentos y márgenes la marca EMEA. Los contratos de servicio deben usar las condiciones generales aprobadas por Legal. En el sector público aplica la Ley de Contratos del Sector Público (fuera de este proceso).'
    },
    diagnostico: {
      problemas: 'Una oferta tarda entre 5 y 10 días laborables. El cliente se queja y en algunos casos se ha perdido la venta frente a la competencia. Hay errores de precio por usar tarifas antiguas y luego hay que rehacer la oferta o aceptar un margen menor. Preventa es un cuello de botella. Nadie sabe en qué paso está cada oferta sin preguntar por email. Las aprobaciones de descuento no tienen plazo.',
      frecuencia_problema: 'A menudo',
      afectados: ['Mi equipo', 'Otras áreas', 'Clientes', 'Dirección', 'EMEA'],
      impacto: ['Tiempo', 'Errores', 'Retrasos al cliente', 'Coste'],
      gravedad: 4,
      dependencia_personas: 'Sí, de pocas personas',
      dependencia_detalle: 'Los dos técnicos de preventa (configuración y cálculo de producción) y el jefe de ventas que sabe qué operaciones pasar a Bid Center para pedir fondos Tender a EMEA.',
      intentos_previos: 'Se hizo una plantilla de Word común hace dos años, pero cada comercial la ha ido modificando. Se propuso un Excel de pricing único, pero no se mantuvo actualizado.',
      datos_cuantitativos: 'Tiempo medio estimado: 7 días laborables. Aproximadamente 1 de cada 10 ofertas se rehace por error de precio. Las escaladas a EMEA tardan entre 3 y 7 días.'
    },
    optimizacion: {
      restricciones: { seleccion: ['Sistemas corporativos', 'Normas EMEA', 'Plantilla'], otra: '' },
      herramientas_disponibles: { seleccion: ['Microsoft 365 / Teams', 'Power Automate', 'Copilot', 'Therefore'], otra: '' },
      ambicion: 'Rediseño parcial',
      plazo: '1–3 meses',
      prioridad: 'Tiempo',
      ideas_usuario: 'Tener una única tarifa vigente publicada en Therefore. Que la plantilla de oferta se rellene sola con los datos del cálculo. Ver el estado de cada oferta en un tablero de Teams. Definir niveles de descuento claros para no escalar casos sencillos.'
    }
  }
}

// Datos de ejemplo para una herramienta suelta, sacados del ejemplo completo
const BASICO = ['nombre_proceso', 'area_negocio', 'funcion', 'funcion_otra', 'pais']

export function ejemploHerramienta(ej, tipo) {
  const general = Object.fromEntries(BASICO.filter(k => ej.general[k] !== undefined).map(k => [k, ej.general[k]]))
  const c = ej.captura
  const d = ej.diagnostico
  const o = ej.optimizacion
  let modulo
  if (tipo === 'documentar') modulo = structuredClone(c)
  if (tipo === 'diagnostico') {
    modulo = {
      proceso_descripcion: `El comercial registra la oportunidad en SFDC, pide la configuración a preventa, calcula el precio en su Excel, pide aprobación del descuento (y, si es una operación Tender, Bid Center pide a EMEA la ayuda económica), redacta la oferta en Word, la revisa Legal si hay cambios de contrato y se envía firmada. Si se gana, pasa a CPQ para aprobar producto y precio, y Business Operations da de alta el pedido en Oracle R12 para facturarlo. ${c.descripcion_libre}`,
      sistemas: structuredClone(c.sistemas),
      ...structuredClone(d)
    }
  }
  if (tipo === 'optimizar') {
    modulo = {
      pasos: structuredClone(c.pasos),
      volumen: c.volumen,
      frecuencia: c.frecuencia,
      problemas: d.problemas,
      ...structuredClone(o)
    }
  }
  if (tipo === 'control') {
    modulo = {
      pasos: structuredClone(c.pasos),
      criterio_exito: 'Oferta enviada en menos de 3 días laborables, con la tarifa vigente y el descuento aprobado por quien corresponde.',
      riesgos: 'Precios calculados con una tarifa antigua. Descuentos enviados sin la aprobación que corresponde. Condiciones de contrato distintas de las aprobadas por Legal. Precio en CPQ distinto del ofertado. Pedido en Oracle R12 que no coincide con lo aprobado en CPQ.',
      momento: 'Al terminar cada ejecución'
    }
  }
  return { general, modulo }
}
