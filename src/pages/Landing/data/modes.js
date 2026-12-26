// Modos de la sección «Qué puedes hacer». Ejemplos genéricos: ningún cliente real.
// ruta: formulario de la app al que lleva el modo si hay sesión (si no, a Solicitar acceso).
// items: [marca, título, nota]
export const MODES = [
  {
    id: 'completo',
    label: 'Análisis completo',
    title: 'Análisis completo',
    text: 'El proceso de principio a fin: cómo es hoy, qué falla y cómo debería ser.',
    out: 'Resultado: informe completo, listo para dirección.',
    ruta: '/expedientes',
    items: [
      ['1', 'Mapa del proceso actual', 'Pasos, responsables y sistemas'],
      ['2', 'Problemas priorizados', 'Esperas, dobles entradas y decisiones sin dueño'],
      ['3', 'Proceso propuesto', 'Mismo resultado, con menos pasos'],
      ['4', 'Plan por fases y checklist', 'De lo rápido a lo estructural']
    ]
  },
  {
    id: 'documentar',
    label: 'Documentar',
    title: 'Documentar un proceso',
    text: 'Pasos, responsables y sistemas, tal como se trabaja hoy.',
    out: 'Resultado: mapa del proceso listo para compartir.',
    ruta: '/herramientas/documentar',
    items: [
      ['1', 'Comercial prepara la oferta', 'Ventas · CRM'],
      ['2', 'Pide un descuento especial', 'Ventas · correo electrónico'],
      ['3', 'Dirección comercial lo aprueba', 'Dirección · correo electrónico'],
      ['4', 'Se registra el pedido', 'Administración · ERP']
    ]
  },
  {
    id: 'diagnostico',
    label: 'Analizar un problema',
    title: 'Analizar un problema',
    text: 'Describe el síntoma y obtén las causas probables, de más a menos peso.',
    out: 'Resultado: causas priorizadas y cómo comprobarlas.',
    ruta: '/herramientas/diagnostico',
    items: [
      ['!', 'La aprobación va por correo, sin plazo', 'Nadie ve qué está pendiente ni desde cuándo'],
      ['!', 'No hay umbrales de descuento', 'Todo descuento sube a dirección'],
      ['?', 'Datos tecleados dos veces', 'Del configurador al ERP a mano']
    ]
  },
  {
    id: 'optimizar',
    label: 'Optimizar',
    title: 'Optimizar un proceso',
    text: 'Propuesta de proceso mejorado, por fases y con el esfuerzo de cada cambio.',
    out: 'Resultado: plan de mejora por fases.',
    ruta: '/herramientas/optimizar',
    items: [
      ['1', 'Umbrales de aprobación por importe', 'Lo pequeño se aprueba solo'],
      ['2', 'Aprobación en un flujo con plazo', 'En las herramientas que ya usáis'],
      ['3', 'Precio al ERP sin copiar', 'Se elimina la doble entrada']
    ]
  },
  {
    id: 'control',
    label: 'Checklist de control',
    title: 'Checklist de control',
    text: 'Los puntos de control que debe cumplir el proceso, para revisarlo o auditarlo.',
    out: 'Resultado: checklist exportable.',
    ruta: '/herramientas/control',
    items: [
      ['✓', 'Descuento sobre umbral con aprobación registrada', 'Quién aprobó y cuándo'],
      ['✓', 'Precio del pedido igual al de la oferta', 'Configurador frente a ERP'],
      ['✓', 'Excepción documentada', 'Motivo y responsable']
    ]
  }
]
