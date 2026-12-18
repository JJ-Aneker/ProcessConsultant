// Envío de correo por SMTP (el mismo servidor que la web de Aneker).
//
// Variables de entorno (solo en el backend):
//   SMTP_HOST, SMTP_PORT (465 = SSL), SMTP_USER, SMTP_PASS
//   MAIL_FROM        remitente de los correos (por defecto info@aneker.es)
//   MAIL_TO          quién recibe el aviso interno de cada solicitud (por defecto MAIL_FROM)
//   MAIL_MOCK=true   no envía nada: guarda los correos en data/correos para revisarlos.
//                    En local se activa solo si falta la configuración SMTP.
import fs from 'node:fs/promises'
import path from 'node:path'
import nodemailer from 'nodemailer'
import { enVercel } from './env.js'

export const remitente = () => process.env.MAIL_FROM || 'info@aneker.es'
export const destinoAvisos = () => process.env.MAIL_TO || remitente()
export const smtpConfigurado = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
export const correoMock = () => process.env.MAIL_MOCK === 'true' || (!enVercel && !smtpConfigurado())

let transporte = null
function getTransporte() {
  if (!transporte) {
    const port = Number(process.env.SMTP_PORT || 465)
    transporte = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000
    })
  }
  return transporte
}

const DIR_MOCK = path.resolve(process.cwd(), 'data', 'correos')

// Envía un correo. Devuelve { ok, mock?, error? }; nunca lanza.
export async function enviar({ to, replyTo, subject, text, html, nombreRemitente = 'Nagare' }) {
  const mensaje = {
    from: { name: nombreRemitente, address: remitente() },
    to,
    replyTo,
    subject: subject.replace(/[\r\n]+/g, ' '),
    text,
    html
  }
  if (correoMock()) {
    if (enVercel) return { ok: true, mock: true }
    const nombre = `${new Date().toISOString().replace(/[:.]/g, '-')}-${String(to).replace(/[^a-z0-9@.]/gi, '_')}`
    await fs.mkdir(DIR_MOCK, { recursive: true })
    await fs.writeFile(path.join(DIR_MOCK, `${nombre}.html`), html, 'utf8')
    console.log(`[correo simulado] «${mensaje.subject}» → ${to} (data/correos/${nombre}.html)`)
    return { ok: true, mock: true }
  }
  if (!smtpConfigurado()) return { ok: false, error: 'Falta la configuración SMTP (SMTP_HOST, SMTP_USER, SMTP_PASS).' }
  try {
    await getTransporte().sendMail(mensaje)
    return { ok: true }
  } catch (e) {
    console.error(`No se pudo enviar el correo a ${to}:`, e.message)
    return { ok: false, error: e.message }
  }
}

// ── Plantillas ────────────────────────────────────────────────────────────────
// Los correos no admiten variables CSS: los colores son los de la marca
// (public/brand/LEEME.md y src/styles/nagare-tokens.css), escritos a mano.
const C = {
  marca: '#263259', tinta: '#1B2440', texto: '#3E4A66', suave: '#5A6580',
  fondo: '#F3F5F9', borde: '#DDE2EC', verde: '#2B6F7C', ambar: '#F2B356'
}
const FUENTE = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"

export const escapar = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const parrafos = (s) => escapar(s).replace(/\n/g, '<br>')

const sitio = () => (process.env.SITE_URL || 'https://nagare.aneker.es').replace(/\/$/, '')

function marco({ preheader, cuerpo, pie }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Nagare</title>
</head>
<body style="margin:0;padding:0;background:${C.fondo};font-family:${FUENTE};-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapar(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.fondo};padding:32px 12px;">
<tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid ${C.borde};">
    <tr><td style="background:${C.marca};padding:28px 40px;" align="left">
      <a href="${sitio()}" style="text-decoration:none;"><img src="${sitio()}/brand/nagare-logotipo-horizontal@2x.png" width="220" height="89" alt="Nagare · The Process Consultant" style="display:block;border:0;width:220px;height:auto;"></a>
    </td></tr>
    <tr><td style="padding:40px 40px 32px;">${cuerpo}</td></tr>
    <tr><td style="background:${C.fondo};padding:24px 40px;border-top:1px solid ${C.borde};font-size:13px;line-height:1.6;color:${C.suave};">${pie}</td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`
}

function tablaDatos(filas) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${
    filas.filter(([, v]) => v).map(([k, v]) => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid ${C.borde};font-size:14px;color:${C.suave};width:150px;vertical-align:top;">${escapar(k)}</td>
      <td style="padding:8px 0;border-bottom:1px solid ${C.borde};font-size:14px;color:${C.tinta};vertical-align:top;">${parrafos(v)}</td>
    </tr>`).join('')}
  </table>`
}

const PASOS = [
  ['Te escribimos para fijar la fecha', 'Desde este mismo correo, en los próximos días laborables.'],
  ['Una videollamada de unos 30 minutos', 'Vemos cómo Nagare analiza un proceso real de tu empresa.'],
  ['Trae un proceso que os cueste', 'Un procedimiento en Word, un diagrama o simplemente cómo lo hacéis hoy.']
]

export function correoConfirmacion(s) {
  const nombrePila = s.nombre.split(' ')[0]
  const asunto = 'Hemos recibido tu solicitud de demo de Nagare'
  const pasos = PASOS.map(([t, d], i) => `
    <tr>
      <td style="width:36px;vertical-align:top;padding:0 0 16px;">
        <div style="width:26px;height:26px;border-radius:13px;background:${C.marca};color:#FFFFFF;font-size:13px;font-weight:700;line-height:26px;text-align:center;">${i + 1}</div>
      </td>
      <td style="vertical-align:top;padding:2px 0 16px;font-size:15px;line-height:1.5;color:${C.texto};">
        <strong style="color:${C.tinta};">${t}.</strong><br>${d}
      </td>
    </tr>`).join('')

  const cuerpo = `
    <h1 style="margin:0 0 20px;font-family:'Outfit',${FUENTE};font-size:26px;line-height:1.25;font-weight:700;color:${C.tinta};">Solicitud recibida</h1>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${C.texto};">Hola ${escapar(nombrePila)},</p>
    <p style="margin:0 0 28px;font-size:16px;line-height:1.6;color:${C.texto};">Gracias por tu interés en Nagare. Hemos recibido tu solicitud de demo para <strong style="color:${C.tinta};">${escapar(s.empresa)}</strong> y te escribiremos para concretar la fecha.</p>
    <p style="margin:0 0 14px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${C.verde};">Qué esperar</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${pasos}</table>
    <p style="margin:16px 0 10px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${C.verde};">Tu solicitud</p>
    ${tablaDatos([['Nombre', s.nombre], ['Empresa', s.empresa], ['Correo', s.email], ['Teléfono', s.telefono], ['Qué te gustaría ver', s.mensaje]])}
    <p style="margin:28px 0 0;font-size:15px;line-height:1.6;color:${C.texto};">Si quieres cambiar algo o añadir contexto, responde a este correo.</p>
    <p style="margin:24px 0 0;font-size:15px;line-height:1.6;color:${C.texto};">Un saludo,<br><strong style="color:${C.tinta};">El equipo de Nagare · Aneker</strong></p>`

  const pie = `
    <strong style="color:${C.tinta};">Nagare</strong> · The Process Consultant · Un producto de <a href="https://aneker.es" style="color:${C.verde};">Aneker</a><br>
    Recibes este correo porque has solicitado una demo en <a href="${sitio()}" style="color:${C.verde};">${sitio().replace(/^https?:\/\//, '')}</a>.
    Solo usaremos tus datos para contactarte sobre la demo (<a href="https://aneker.es/privacidad/" style="color:${C.verde};">política de privacidad</a>).`

  const texto = [
    `Hola ${nombrePila},`,
    '',
    `Gracias por tu interés en Nagare. Hemos recibido tu solicitud de demo para ${s.empresa} y te escribiremos para concretar la fecha.`,
    '',
    'QUÉ ESPERAR',
    ...PASOS.map(([t, d], i) => `${i + 1}. ${t}. ${d}`),
    '',
    'TU SOLICITUD',
    `Nombre: ${s.nombre}`,
    `Empresa: ${s.empresa}`,
    `Correo: ${s.email}`,
    ...(s.telefono ? [`Teléfono: ${s.telefono}`] : []),
    ...(s.mensaje ? [`Qué te gustaría ver: ${s.mensaje}`] : []),
    '',
    'Si quieres cambiar algo o añadir contexto, responde a este correo.',
    '',
    'Un saludo,',
    'El equipo de Nagare · Aneker',
    '',
    '--',
    `Nagare · The Process Consultant · ${sitio()}`,
    'Política de privacidad: https://aneker.es/privacidad/'
  ].join('\n')

  return { subject: asunto, text: texto, html: marco({ preheader: 'Te escribiremos para concretar la fecha de la demo.', cuerpo, pie }) }
}

export function correoAviso(s, { id, fecha, origen }) {
  const cuando = new Date(fecha).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'full', timeStyle: 'short' })
  const asunto = `Nueva solicitud de demo: ${s.empresa} (${s.nombre})`
  const cuerpo = `
    <h1 style="margin:0 0 8px;font-family:'Outfit',${FUENTE};font-size:24px;line-height:1.25;font-weight:700;color:${C.tinta};">Nueva solicitud de demo</h1>
    <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:${C.texto};">Responde a este correo para escribir directamente a ${escapar(s.nombre)}.</p>
    ${tablaDatos([['Nombre', s.nombre], ['Empresa', s.empresa], ['Correo', s.email], ['Teléfono', s.telefono], ['Qué quiere ver', s.mensaje], ['Fecha', cuando], ['Origen', origen], ['Referencia', id]])}`
  const pie = 'Aviso automático del formulario de demo de Nagare. La solicitud queda guardada en la tabla nagare_solicitudes_demo de Supabase.'
  const texto = [
    'NUEVA SOLICITUD DE DEMO',
    '',
    `Nombre: ${s.nombre}`, `Empresa: ${s.empresa}`, `Correo: ${s.email}`,
    `Teléfono: ${s.telefono || '—'}`, `Qué quiere ver: ${s.mensaje || '—'}`,
    '', `Fecha: ${cuando}`, `Origen: ${origen || '—'}`, `Referencia: ${id}`
  ].join('\n')
  return { subject: asunto, text: texto, html: marco({ preheader: `${s.nombre} · ${s.empresa}`, cuerpo, pie }) }
}
