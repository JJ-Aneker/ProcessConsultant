// Datos del ejemplo ilustrativo del hero. Es contenido estático: la landing no llama a la IA.
// Cada fila: [distintivo, título, nota]. El distintivo decide el tono:
// '!' problema, '?' a validar, '✓' control, número = paso.

export const HERO_PROCESO = 'Aprobación de descuentos en ofertas'

export const HERO_MODOS = [
  {
    id: 'doc',
    tab: 'Documentar',
    ask: 'Documentar el proceso.',
    intro: 'Pasos, responsables y sistemas, tal como se trabaja hoy.',
    foot: 'Resultado: mapa del proceso listo para compartir.',
    items: [
      ['1', 'Comercial prepara la oferta', 'Ventas · CRM'],
      ['2', 'Configura producto y precio', 'Ventas · configurador'],
      ['3', 'Pide un descuento especial', 'Ventas · correo electrónico'],
      ['4', 'Dirección comercial lo aprueba', 'Dirección · correo electrónico'],
      ['5', 'Se registra el pedido', 'Administración · ERP']
    ]
  },
  {
    id: 'prob',
    tab: 'Analizar un problema',
    ask: 'Las ofertas con descuento tardan en salir.',
    intro: 'Causas probables, de más a menos peso.',
    foot: 'Resultado: causas priorizadas y preguntas para validarlas.',
    items: [
      ['!', 'La aprobación va por correo, sin plazo', 'Nadie ve qué está pendiente ni desde cuándo'],
      ['!', 'No hay umbrales de descuento', 'Todo descuento, por pequeño que sea, sube a dirección'],
      ['?', 'Datos tecleados dos veces', 'El precio se copia a mano del configurador al ERP'],
      ['?', 'Excepciones sin regla', 'Cada caso especial se resuelve de forma distinta']
    ]
  },
  {
    id: 'opt',
    tab: 'Optimizar',
    ask: 'Proceso propuesto.',
    intro: 'Mismo resultado, con menos esperas y menos pasos manuales.',
    foot: 'Resultado: plan por fases, de lo rápido a lo estructural.',
    items: [
      ['1', 'Umbrales de aprobación por importe', 'Lo pequeño se aprueba solo; lo grande sube con contexto'],
      ['2', 'Aprobación en un flujo con plazo', 'En el gestor documental o de flujos que ya usáis'],
      ['3', 'Precio del configurador al ERP sin copiar', 'Se elimina la doble entrada'],
      ['4', 'Registro de excepciones', 'Para convertir los casos repetidos en regla']
    ]
  },
  {
    id: 'chk',
    tab: 'Checklist de control',
    ask: 'Controles del proceso.',
    intro: 'Lo que hay que comprobar en cada pedido.',
    foot: 'Resultado: checklist exportable para auditoría interna.',
    items: [
      ['✓', 'Descuento sobre umbral con aprobación registrada', 'Quién aprobó y cuándo'],
      ['✓', 'Precio del pedido igual al de la oferta', 'Comparación configurador / ERP'],
      ['✓', 'Oferta vigente al registrar el pedido', 'Fecha de validez'],
      ['✓', 'Excepción documentada', 'Motivo y responsable']
    ]
  }
]

// Texto que leen los lectores de pantalla para cada distintivo
export const BADGE_SR = { '!': 'Problema:', '?': 'A validar:', '✓': 'Control:' }
