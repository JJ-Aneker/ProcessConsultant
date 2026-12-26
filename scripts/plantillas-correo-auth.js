// Genera las plantillas de los correos de Supabase Auth (alta, recuperar contraseña…)
// en castellano y con la marca Nagare: supabase/nagare/correos/*.html y LEEME.md.
//
//   npm run nagare:plantillas
//
// Se pegan a mano en Supabase → Authentication → Emails → Templates. Usan las variables
// de Supabase ({{ .ConfirmationURL }}, {{ .Token }}, {{ .Email }}, {{ .NewEmail }}).
// Mismo diseño que los correos del formulario de demo (server/correo.js).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIR = path.join(ROOT, 'supabase', 'nagare', 'correos')
const SITIO = 'https://nagare.aneker.es'
const CONTACTO = 'hola@aneker.es'

// Los correos no admiten variables CSS: colores de la marca escritos a mano (como en server/correo.js)
const C = {
  marca: '#263259', tinta: '#1B2440', texto: '#3E4A66', suave: '#5A6580',
  fondo: '#F3F5F9', borde: '#DDE2EC', verde: '#2B6F7C', ambar: '#F2B356'
}
const FUENTE = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif"

const p = (html, extra = '') => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${C.texto};${extra}">${html}</p>`

const boton = (texto, url = '{{ .ConfirmationURL }}') => `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:12px 0 28px;">
      <tr><td style="border-radius:10px;background:${C.ambar};">
        <a href="${url}" style="display:inline-block;padding:14px 28px;font-family:${FUENTE};font-size:16px;font-weight:700;color:${C.tinta};text-decoration:none;border-radius:10px;">${texto}</a>
      </td></tr>
    </table>`

const enlaceAlternativo = `
    <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:${C.suave};">Si el botón no funciona, copia esta dirección en el navegador:</p>
    <p style="margin:0 0 24px;font-size:13px;line-height:1.5;word-break:break-all;"><a href="{{ .ConfirmationURL }}" style="color:${C.verde};">{{ .ConfirmationURL }}</a></p>`

const firma = p(`Un saludo,<br><strong style="color:${C.tinta};">El equipo de Nagare · Aneker</strong>`, 'margin-top:8px;')

function marco({ preheader, titulo, cuerpo, motivo }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Nagare</title>
</head>
<body style="margin:0;padding:0;background:${C.fondo};font-family:${FUENTE};-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.fondo};padding:32px 12px;">
<tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid ${C.borde};">
    <tr><td style="background:${C.marca};padding:28px 40px;" align="left">
      <a href="${SITIO}" style="text-decoration:none;"><img src="${SITIO}/brand/nagare-logotipo-horizontal@2x.png" width="220" height="89" alt="Nagare · The Process Consultant" style="display:block;border:0;width:220px;height:auto;"></a>
    </td></tr>
    <tr><td style="padding:40px 40px 32px;">
    <h1 style="margin:0 0 20px;font-family:'Outfit',${FUENTE};font-size:26px;line-height:1.25;font-weight:700;color:${C.tinta};">${titulo}</h1>${cuerpo}
    </td></tr>
    <tr><td style="background:${C.fondo};padding:24px 40px;border-top:1px solid ${C.borde};font-size:13px;line-height:1.6;color:${C.suave};">
      <strong style="color:${C.tinta};">Nagare</strong> · The Process Consultant · Un producto de <a href="https://aneker.es" style="color:${C.verde};">Aneker</a><br>
      ${motivo} ¿Dudas? Escríbenos a <a href="mailto:${CONTACTO}" style="color:${C.verde};">${CONTACTO}</a>.
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>
`
}

const NO_FUISTE = (accion) => p(`Si no has ${accion}, ignora este correo: no cambiará nada.`, `font-size:14px;color:${C.suave};`)

const PLANTILLAS = [
  {
    archivo: 'confirmar-alta.html',
    supabase: 'Confirm signup',
    asunto: 'Confirma tu correo para Nagare',
    preheader: 'Un clic para confirmar tu correo. Después revisamos tu solicitud.',
    titulo: 'Confirma tu correo',
    cuerpo: [
      p('Hola,'),
      p(`Has creado una cuenta en Nagare con <strong style="color:${C.tinta};">{{ .Email }}</strong>. Confirma que este correo es tuyo:`),
      boton('Confirmar mi correo'),
      p(`Después revisamos tu solicitud y activamos la cuenta a mano. Te avisaremos cuando puedas entrar.`),
      enlaceAlternativo,
      NO_FUISTE('creado una cuenta en Nagare'),
      firma
    ],
    motivo: `Recibes este correo porque alguien ha creado una cuenta en <a href="${SITIO}" style="color:${C.verde};">nagare.aneker.es</a> con esta dirección.`
  },
  {
    archivo: 'invitacion.html',
    supabase: 'Invite user',
    asunto: 'Te han invitado a Nagare',
    preheader: 'Acepta la invitación y elige tu contraseña.',
    titulo: 'Te damos la bienvenida a Nagare',
    cuerpo: [
      p('Hola,'),
      p(`Te han invitado a usar Nagare, el consultor de procesos que te devuelve el mapa, los atascos y un plan de mejora de cada proceso.`),
      p(`Acepta la invitación y elige la contraseña con la que entrarás:`),
      boton('Aceptar la invitación'),
      p(`El enlace caduca en 24 horas. Si caduca, pide otro en <a href="${SITIO}/recuperar" style="color:${C.verde};">nagare.aneker.es/recuperar</a>.`, 'font-size:14px;'),
      enlaceAlternativo,
      firma
    ],
    motivo: 'Recibes este correo porque un administrador de Nagare te ha invitado.'
  },
  {
    archivo: 'recuperar-contrasena.html',
    supabase: 'Reset Password',
    asunto: 'Elige una contraseña nueva para Nagare',
    preheader: 'El enlace caduca en una hora.',
    titulo: 'Elige una contraseña nueva',
    cuerpo: [
      p('Hola,'),
      p(`Hemos recibido una petición para elegir una contraseña nueva para <strong style="color:${C.tinta};">{{ .Email }}</strong>.`),
      boton('Elegir contraseña'),
      p('El enlace caduca en una hora y solo sirve una vez. Ábrelo en el mismo navegador en el que lo pediste.', 'font-size:14px;'),
      enlaceAlternativo,
      NO_FUISTE('pedido cambiar la contraseña'),
      firma
    ],
    motivo: 'Recibes este correo porque se ha pedido recuperar la contraseña de tu cuenta de Nagare.'
  },
  {
    archivo: 'enlace-acceso.html',
    supabase: 'Magic Link',
    asunto: 'Tu enlace para entrar en Nagare',
    preheader: 'Entra con un clic. El enlace caduca en una hora.',
    titulo: 'Entra en Nagare',
    cuerpo: [
      p('Hola,'),
      p('Pulsa el botón para entrar en tu espacio de Nagare sin contraseña:'),
      boton('Entrar en Nagare'),
      p('El enlace caduca en una hora y solo sirve una vez.', 'font-size:14px;'),
      enlaceAlternativo,
      NO_FUISTE('pedido entrar en Nagare'),
      firma
    ],
    motivo: 'Recibes este correo porque se ha pedido un enlace para entrar en tu cuenta de Nagare.'
  },
  {
    archivo: 'cambio-correo.html',
    supabase: 'Change Email Address',
    asunto: 'Confirma tu nuevo correo en Nagare',
    preheader: 'Confirma el cambio de correo de tu cuenta.',
    titulo: 'Confirma el cambio de correo',
    cuerpo: [
      p('Hola,'),
      p(`Se ha pedido cambiar el correo de tu cuenta de Nagare de <strong style="color:${C.tinta};">{{ .Email }}</strong> a <strong style="color:${C.tinta};">{{ .NewEmail }}</strong>.`),
      boton('Confirmar el cambio'),
      enlaceAlternativo,
      NO_FUISTE('pedido este cambio'),
      firma
    ],
    motivo: 'Recibes este correo porque se ha pedido cambiar el correo de tu cuenta de Nagare.'
  },
  {
    archivo: 'codigo-verificacion.html',
    supabase: 'Reauthentication',
    asunto: 'Tu código de verificación de Nagare',
    preheader: 'Escribe este código en Nagare para continuar.',
    titulo: 'Tu código de verificación',
    cuerpo: [
      p('Hola,'),
      p('Escribe este código en Nagare para confirmar que eres tú:'),
      `
    <p style="margin:8px 0 28px;font-family:'Courier New',monospace;font-size:32px;font-weight:700;letter-spacing:.3em;color:${C.tinta};background:${C.fondo};border:1px solid ${C.borde};border-radius:10px;padding:16px 24px;display:inline-block;">{{ .Token }}</p>`,
      p('El código caduca en unos minutos.', 'font-size:14px;'),
      NO_FUISTE('pedido este código'),
      firma
    ],
    motivo: 'Recibes este correo porque se ha pedido un código de verificación para tu cuenta de Nagare.'
  }
]

fs.mkdirSync(DIR, { recursive: true })
for (const t of PLANTILLAS) {
  fs.writeFileSync(path.join(DIR, t.archivo), marco({ ...t, cuerpo: t.cuerpo.join('') }), 'utf8')
}

const leeme = `# Correos de Supabase Auth · Nagare

Generados con \`npm run nagare:plantillas\` (scripts/plantillas-correo-auth.js). No los
edites a mano: cambia el script y vuelve a generarlos.

Dónde se pegan: Supabase → proyecto **nagare** → Authentication → Emails → Templates.
En cada plantilla: copia el **asunto** en «Subject» y el contenido entero del archivo
en «Message body» (pestaña Source / HTML). Guarda cada una.

| Plantilla en Supabase | Asunto | Archivo |
|---|---|---|
${PLANTILLAS.map(t => `| ${t.supabase} | ${t.asunto} | \`${t.archivo}\` |`).join('\n')}

Remitente (Authentication → Emails → SMTP Settings): \`Nagare <${CONTACTO}>\`.
`
fs.writeFileSync(path.join(DIR, 'LEEME.md'), leeme, 'utf8')
console.log(`${PLANTILLAS.length} plantillas en ${path.relative(ROOT, DIR)}`)
