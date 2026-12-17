// Respuestas de ejemplo para el modo simulado (BEDROCK_MOCK=true).
// Sirven para probar la interfaz sin llamar a Bedrock. Caso: alta de pedidos de partners en IPSG.

const comunes = (extra = {}) => ({
  supuestos: ['El pedido llega siempre por email desde el partner', 'No hay integración entre el portal de partners y el ERP'],
  datos_faltantes: ['Número real de pedidos rechazados por error de datos al mes'],
  confianza: 'media',
  ...extra
})

export const MOCKS = {
  captura: {
    objetivo: 'Registrar en el ERP los pedidos de partners de IPSG sin errores, para que logística sirva el equipo en plazo y finanzas facture lo pactado.',
    disparador: 'Llega un pedido del partner por email al buzón de Business Operations.',
    fin: 'El pedido queda grabado en el ERP y el partner recibe la confirmación con número de pedido.',
    pasos: [
      { n: 1, accion: 'Revisar el email y descargar el pedido adjunto', rol: 'Gestor de pedidos', sistema: 'Outlook', entrada: 'Email del partner', salida: 'Pedido en PDF o Excel', tiempo_min: 5, decision: false },
      { n: 2, accion: 'Comprobar precios contra la oferta aprobada', rol: 'Gestor de pedidos', sistema: 'Excel de ofertas', entrada: 'Pedido', salida: 'Pedido validado o con discrepancias', tiempo_min: 15, decision: true },
      { n: 3, accion: 'Pedir aprobación al responsable comercial si hay descuento fuera de oferta', rol: 'Responsable comercial', sistema: 'Email', entrada: 'Discrepancias', salida: 'Aprobación o rechazo', tiempo_min: 60, decision: true },
      { n: 4, accion: 'Grabar el pedido en el ERP', rol: 'Gestor de pedidos', sistema: 'ERP', entrada: 'Pedido validado', salida: 'Número de pedido', tiempo_min: 20, decision: false },
      { n: 5, accion: 'Enviar confirmación al partner', rol: 'Gestor de pedidos', sistema: 'Outlook', entrada: 'Número de pedido', salida: 'Confirmación enviada', tiempo_min: 5, decision: false }
    ],
    roles: [
      { rol: 'Gestor de pedidos', responsabilidad: 'Recibe, valida y graba el pedido', tipo: 'interno' },
      { rol: 'Responsable comercial', responsabilidad: 'Aprueba descuentos fuera de oferta', tipo: 'interno' },
      { rol: 'Partner', responsabilidad: 'Envía el pedido con los datos del cliente final', tipo: 'partner' }
    ],
    puntos_criticos: ['Comprobación de precios contra una oferta que vive en un Excel', 'Aprobación del descuento por email, sin plazo'],
    senales_alerta: [
      { tipo: 'dependencia_persona', detalle: 'Solo un gestor sabe localizar la oferta vigente de cada partner.' },
      { tipo: 'decision_mal_ubicada', detalle: 'El responsable comercial aprueba descuentos pequeños que podría resolver Business Operations con una regla.' }
    ],
    criterio_exito: 'Pedido grabado en el ERP en menos de 24 horas y sin diferencias de precio con la oferta.',
    ...comunes()
  },

  diagnostico: {
    resumen: 'El retraso no está en la grabación sino en la validación de precios y en la aprobación de descuentos, que dependen de un Excel y de un email sin plazo. La causa de fondo es que la oferta aprobada no está en un sistema que el gestor pueda consultar.',
    causas: [
      { causa: 'Las ofertas aprobadas se guardan en Excel por comercial', capa: 'sistema', evidencia: 'Paso 2 tarda 15 minutos y depende de encontrar el archivo correcto', como_genera_problema: 'Se valida contra versiones antiguas y aparecen diferencias de precio' },
      { causa: 'No hay umbral de descuento que Business Operations pueda aprobar', capa: 'decision', evidencia: 'Todas las discrepancias suben al responsable comercial', como_genera_problema: 'Pedidos parados hasta que el comercial responde' },
      { causa: 'Conocimiento concentrado en un gestor', capa: 'rol', evidencia: 'Señal de alerta en la captura', como_genera_problema: 'En vacaciones o bajas el proceso se frena' }
    ],
    origen: 'Las ofertas se gestionaron siempre desde ventas y nunca se definió un repositorio común con Business Operations.',
    acciones: [
      { prioridad: 1, accion: 'Fijar un umbral de descuento que aprueba Business Operations sin escalar', causa_que_resuelve: 'No hay umbral de descuento', impacto: 'alto', esfuerzo: 'bajo', responsable_sugerido: 'Director de Business Operations' },
      { prioridad: 2, accion: 'Centralizar las ofertas aprobadas en una lista de Therefore', causa_que_resuelve: 'Ofertas en Excel por comercial', impacto: 'alto', esfuerzo: 'medio', responsable_sugerido: 'Responsable de operaciones comerciales' },
      { prioridad: 3, accion: 'Documentar el proceso y formar a un segundo gestor', causa_que_resuelve: 'Conocimiento concentrado', impacto: 'medio', esfuerzo: 'bajo', responsable_sugerido: 'Gestor de pedidos' }
    ],
    riesgo_90_dias: 'Con el cierre de trimestre suben los pedidos: más retrasos en la entrega a cliente final y más abonos por precios mal grabados.',
    alertas: ['Dependencia de una persona en la validación de precios', 'Aprobaciones sin plazo ni sustituto'],
    ...comunes()
  },

  optimizacion: {
    resumen: 'Se elimina la búsqueda manual de la oferta y la mayoría de escalados al comercial. El pedido se valida contra una lista única y solo sube al comercial si supera el umbral.',
    proceso_futuro: [
      { n: 1, accion: 'El pedido entra por un formulario y se guarda en Therefore', rol: 'Partner', sistema: 'Microsoft Forms + Therefore', tiempo_min: 3, automatizable: true, herramienta: 'Power Automate', cambio: 'nuevo' },
      { n: 2, accion: 'Validar precios contra la lista de ofertas aprobadas', rol: 'Gestor de pedidos', sistema: 'Therefore', tiempo_min: 5, automatizable: true, herramienta: 'Power Automate', cambio: 'modificado' },
      { n: 3, accion: 'Aprobar descuentos bajo umbral; escalar solo los superiores', rol: 'Responsable comercial', sistema: 'Teams (aprobaciones)', tiempo_min: 10, automatizable: false, herramienta: 'Teams', cambio: 'modificado' },
      { n: 4, accion: 'Grabar el pedido en el ERP', rol: 'Gestor de pedidos', sistema: 'ERP', tiempo_min: 20, automatizable: false, herramienta: '', cambio: 'igual' },
      { n: 5, accion: 'Confirmación automática al partner', rol: 'Gestor de pedidos', sistema: 'Outlook', tiempo_min: 2, automatizable: true, herramienta: 'Power Automate', cambio: 'modificado' }
    ],
    pasos_eliminados: [{ paso_actual: 1, motivo: 'El pedido ya no llega como adjunto de email: entra estructurado por formulario.' }],
    mejoras: [
      { id: 'M1', tipo: 'rapida', descripcion: 'Umbral de descuento aprobable por Business Operations', pasos_afectados: [3], beneficio: 'Menos pedidos parados esperando al comercial', esfuerzo: 'bajo', plazo: '2 semanas', requiere_emea: false },
      { id: 'M2', tipo: 'rapida', descripcion: 'Aprobaciones en Teams con plazo de 24 h y sustituto', pasos_afectados: [3], beneficio: 'Aprobaciones con trazabilidad y plazo', esfuerzo: 'bajo', plazo: '1 mes', requiere_emea: false },
      { id: 'M3', tipo: 'fondo', descripcion: 'Lista única de ofertas aprobadas en Therefore', pasos_afectados: [2], beneficio: 'Validación de precios en minutos y sin versiones antiguas', esfuerzo: 'medio', plazo: '2-3 meses', requiere_emea: false },
      { id: 'M4', tipo: 'fondo', descripcion: 'Integrar el formulario con el ERP', pasos_afectados: [1, 4], beneficio: 'Sin regrabar datos', esfuerzo: 'alto', plazo: '> 6 meses', requiere_emea: true }
    ],
    comparativa: { pasos_antes: 5, pasos_despues: 5, tiempo_antes_min: 105, tiempo_despues_min: 40, estimado: true },
    oportunidades_ia: [
      { id: 'IA1', titulo: 'Resumen del pedido con Copilot en Outlook', pasos: [1, 2], tipo: 'asistente', herramienta: 'Microsoft Copilot en Outlook', que_hace: 'Resume el email del partner y señala referencias, cantidades y descuentos pedidos antes de validar.', beneficio: 'El gestor ve de un vistazo qué revisar y no se le pasan líneas.', ahorro_min: 4, esfuerzo: 'bajo', disponibilidad: 'aprobada', supervision: 'El gestor comprueba el resumen contra el pedido original.' },
      { id: 'IA2', titulo: 'Comparación de precios con Copilot en Excel', pasos: [2], tipo: 'analisis', herramienta: 'Microsoft Copilot en Excel', que_hace: 'Compara las líneas del pedido con la oferta aprobada y marca las diferencias.', beneficio: 'Validación en minutos y menos errores de precio.', ahorro_min: 8, esfuerzo: 'bajo', disponibilidad: 'aprobada', supervision: 'El gestor decide si una diferencia se aprueba o se escala.' },
      { id: 'IA3', titulo: 'Lectura automática de pedidos en PDF', pasos: [1], tipo: 'extraccion', herramienta: 'AI Builder (Power Automate)', que_hace: 'Extrae los datos de los pedidos que aún lleguen en PDF y los pasa al formulario.', beneficio: 'Elimina la copia manual de pedidos que no usan el formulario.', ahorro_min: 10, esfuerzo: 'medio', disponibilidad: 'requiere_aprobacion', supervision: 'El gestor valida los campos extraídos antes de grabar.' }
    ],
    plan_implantacion: [
      { fase: 'Fase 1 · Reglas', acciones: ['M1', 'M2', 'IA1'], plazo: 'Mes 1' },
      { fase: 'Fase 2 · Ofertas', acciones: ['M3', 'IA2'], plazo: 'Meses 2-3' },
      { fase: 'Fase 3 · Integración', acciones: ['M4', 'IA3'], plazo: 'Pendiente de EMEA' }
    ],
    riesgos_cambio: ['Partners que sigan enviando pedidos por email', 'La integración con el ERP necesita aprobación de EMEA'],
    ...comunes()
  },

  control: {
    checklist: [
      { id: 'C1', criterio: 'El pedido tiene número de oferta de la lista de Therefore', paso: 2, critico: true },
      { id: 'C2', criterio: 'El precio de cada línea coincide con la oferta', paso: 2, critico: true },
      { id: 'C3', criterio: 'Si el descuento supera el umbral, hay aprobación registrada en Teams', paso: 3, critico: true },
      { id: 'C4', criterio: 'El pedido está grabado en el ERP en menos de 24 h desde su entrada', paso: 4, critico: false },
      { id: 'C5', criterio: 'El partner ha recibido la confirmación con número de pedido', paso: 5, critico: false }
    ],
    senales_mala_ejecucion: ['Pedidos grabados sin número de oferta', 'Aprobaciones por email fuera de Teams'],
    consecuencias_incumplimiento: ['Abonos por precio mal grabado', 'Retraso en la entrega al cliente final'],
    ...comunes({ datos_faltantes: [] })
  },

  sop: {
    nombre: 'Alta de pedidos de partners IPSG',
    info: { rol_responsable: 'Gestor de pedidos', frecuencia: 'Diaria', tiempo_estimado: '40 minutos por pedido', herramientas: ['Therefore', 'Teams', 'ERP', 'Outlook'] },
    objetivo: 'Grabar los pedidos de partners en el ERP en menos de 24 horas y al precio aprobado.',
    cuando_se_usa: 'Cada vez que entra un pedido de partner por el formulario.',
    pasos: [
      { n: 1, que: 'Abrir el pedido en Therefore', como: 'Lista «Pedidos partners», filtro «Pendiente»', criterio_exito: 'El pedido aparece con estado Pendiente' },
      { n: 2, que: 'Validar precios', como: 'Comparar cada línea con la oferta de la lista de ofertas', criterio_exito: 'Todas las líneas coinciden o hay discrepancia anotada' },
      { n: 3, que: 'Resolver el descuento', como: 'Bajo umbral: aprobar. Sobre umbral: lanzar aprobación en Teams', criterio_exito: 'Aprobación registrada' },
      { n: 4, que: 'Grabar en el ERP', como: 'Transacción de alta de pedido con el número de oferta', criterio_exito: 'Número de pedido generado' }
    ],
    checklist_final: ['Número de oferta presente', 'Precios coinciden', 'Aprobación registrada si aplica', 'Confirmación enviada'],
    errores_comunes: [{ error: 'Usar una oferta caducada', que_hacer: 'Comprobar la fecha de validez en la lista antes de validar' }],
    excepciones: ['Pedidos de licitación pública: siguen el procedimiento de Legal'],
    decisiones_fuera_del_rol: ['Aprobar descuentos por encima del umbral', 'Cambiar condiciones de pago'],
    ...comunes({ datos_faltantes: [] })
  },

  informe: {
    titulo: 'Alta de pedidos de partners IPSG: diagnóstico y propuesta',
    resumen_ejecutivo: 'El proceso tarda unos 105 minutos por pedido (estimado) por la búsqueda manual de ofertas y los escalados de descuentos. Con un umbral de descuento y una lista única de ofertas puede bajar a unos 40 minutos sin cambiar sistemas corporativos.',
    que_funciona: ['La grabación en el ERP es estable', 'Los partners conocen el proceso'],
    que_no_funciona: ['Ofertas dispersas en Excel', 'Aprobaciones sin plazo', 'Dependencia de un gestor'],
    decisiones_ahora: [
      { decision: 'Aprobar el umbral de descuento para Business Operations', por_que: 'Elimina la mayoría de esperas sin coste' },
      { decision: 'Asignar dueño a la lista de ofertas en Therefore', por_que: 'Sin dueño, la lista vuelve a quedar desactualizada' }
    ],
    decisiones_pueden_esperar: ['Integración del formulario con el ERP (requiere EMEA)'],
    riesgos_30_90_dias: ['Pico de pedidos al cierre del trimestre', 'Ausencia del gestor que conoce las ofertas'],
    apuesta_ia: 'La IA puede ahorrar unos 22 minutos por pedido (estimado) en lectura y validación, siempre con revisión del gestor. Conviene empezar por la comparación de precios con Copilot en Excel, que ya está aprobado y es el paso más lento. La lectura automática de PDF requiere aprobación previa.',
    ...comunes()
  }
}

// ---- Asistente de entrada (fase 2, etapa 1) ----
const CAMPOS_PEDIDOS = {
  disparador: 'Llega un pedido del partner por email al buzón de Business Operations.',
  resultado_final: 'El pedido está grabado en el ERP y el partner tiene la confirmación con el número de pedido.',
  pasos: [
    { paso: 'Revisar el email y descargar el pedido adjunto', quien: 'Gestor de pedidos', sistema: 'Outlook', tiempo_min: 5 },
    { paso: 'Comprobar precios contra la oferta aprobada', quien: 'Gestor de pedidos', sistema: 'Excel', tiempo_min: 15 },
    { paso: 'Pedir aprobación si hay descuento fuera de oferta', quien: 'Responsable comercial', sistema: 'Email', tiempo_min: 60 },
    { paso: 'Grabar el pedido en el ERP', quien: 'Gestor de pedidos', sistema: 'Oracle R12', tiempo_min: 20 },
    { paso: 'Enviar la confirmación al partner', quien: 'Gestor de pedidos', sistema: 'Outlook', tiempo_min: 5 }
  ],
  roles: [
    { rol: 'Gestor de pedidos', equipo: 'Business Operations', tipo: 'Interno Canon' },
    { rol: 'Responsable comercial', equipo: 'Ventas IPSG', tipo: 'Interno Canon' },
    { rol: 'Partner', equipo: '', tipo: 'Partner/canal' }
  ],
  sistemas: ['Outlook', 'Excel de ofertas', 'Oracle R12', 'Portal de partners'],
  frecuencia: 'Varias veces al día',
  volumen: '200 pedidos/mes',
  documentacion: 'Sí, desactualizada',
  normas_externas: '',
  notas: 'Los pedidos urgentes se graban antes de validar el precio y se corrigen después.'
}

MOCKS.extraccion = {
  campos: CAMPOS_PEDIDOS,
  supuestos: ['El documento describe el proceso de IPSG, no el de ITCG'],
  datos_faltantes: ['¿Hay alguna norma de EMEA o del contrato con el partner que condicione el proceso?', '¿Quién cubre al gestor de pedidos cuando no está?'],
  confianza: 'media'
}

// La entrevista simulada avanza según el número de respuestas que ya hay
const PREGUNTAS_MOCK = [
  ['¿Qué hace que empiece el proceso? Por ejemplo, «llega un pedido por email».', 'Disparador'],
  ['¿Cuándo das el proceso por terminado?', 'Fin del proceso'],
  ['Cuéntame los pasos en orden: qué se hace, quién lo hace y con qué sistema.', 'Pasos'],
  ['¿Cada cuánto se hace y cuántas veces, más o menos?', 'Frecuencia y volumen']
]

MOCKS.entrevista = (prompt) => {
  const m = /<entrevista>([\s\S]*?)<\/entrevista>/.exec(prompt)
  let n = 0
  try { n = JSON.parse(m?.[1] || '[]').length } catch { n = 0 }
  const vacio = { disparador: '', resultado_final: '', pasos: [], roles: [], sistemas: [], frecuencia: '', volumen: '', documentacion: '', normas_externas: '', notas: '' }
  const c = { ...vacio }
  if (n >= 1) c.disparador = CAMPOS_PEDIDOS.disparador
  if (n >= 2) c.resultado_final = CAMPOS_PEDIDOS.resultado_final
  if (n >= 3) { c.pasos = CAMPOS_PEDIDOS.pasos; c.roles = CAMPOS_PEDIDOS.roles; c.sistemas = CAMPOS_PEDIDOS.sistemas }
  if (n >= 4) { c.frecuencia = CAMPOS_PEDIDOS.frecuencia; c.volumen = CAMPOS_PEDIDOS.volumen; c.documentacion = 'No' }
  const sig = PREGUNTAS_MOCK[n]
  return { campos: c, siguiente_pregunta: sig ? sig[0] : '', por_que: sig ? sig[1] : '', terminado: !sig }
}
