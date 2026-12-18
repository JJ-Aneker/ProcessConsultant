// Reglas de la solicitud de demo. Las usan el formulario (/solicitar-demo) y el servidor
// (POST /api/demo), y coinciden con los límites de la tabla nagare_solicitudes_demo.

export const LIMITES = { nombre: 120, empresa: 160, email: 254, telefono: 30, mensaje: 1000 }
export const CAMPOS = ['nombre', 'empresa', 'email', 'telefono', 'mensaje', 'acepta']

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const TELEFONO_RE = /^[+()\d\s.-]{6,30}$/

// Quita espacios sobrantes y caracteres de control (los saltos de línea solo se
// conservan en el mensaje).
const limpiar = (v, multilinea = false) => {
  const s = typeof v === 'string' ? v : ''
  const sinControl = multilinea
    ? s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
    : s.replace(/[\u0000-\u001F\u007F]/g, ' ')
  return sinControl.replace(multilinea ? /[ \t]+/g : /\s+/g, ' ').trim()
}

export function normalizar(entrada = {}) {
  return {
    nombre: limpiar(entrada.nombre),
    empresa: limpiar(entrada.empresa),
    email: limpiar(entrada.email).toLowerCase(),
    telefono: limpiar(entrada.telefono),
    mensaje: limpiar(entrada.mensaje, true),
    acepta: entrada.acepta === true
  }
}

// Devuelve { campo: mensaje } con los errores; vacío si todo está bien.
export function validar(d) {
  const e = {}
  if (d.nombre.length < 2) e.nombre = 'Escribe tu nombre y apellidos.'
  else if (d.nombre.length > LIMITES.nombre) e.nombre = `Usa como máximo ${LIMITES.nombre} caracteres.`
  if (d.empresa.length < 2) e.empresa = 'Escribe el nombre de tu empresa.'
  else if (d.empresa.length > LIMITES.empresa) e.empresa = `Usa como máximo ${LIMITES.empresa} caracteres.`
  if (!d.email) e.email = 'Escribe tu correo de trabajo.'
  else if (d.email.length > LIMITES.email || !EMAIL_RE.test(d.email)) e.email = 'Revisa el correo: debe tener el formato nombre@empresa.com.'
  if (d.telefono && !TELEFONO_RE.test(d.telefono)) e.telefono = 'Revisa el teléfono: usa solo números y espacios. El prefijo +34 es opcional.'
  if (d.mensaje.length > LIMITES.mensaje) e.mensaje = `Usa como máximo ${LIMITES.mensaje} caracteres.`
  if (!d.acepta) e.acepta = 'Marca la casilla para que podamos contactarte.'
  return e
}
