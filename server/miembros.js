// Usuarios de la empresa activa (nagare_miembros). Sustituye a la antigua gestión de
// administradores. Solo los administradores de la empresa (y los superadministradores).
// Reglas:
// - Invitar por correo: si la persona ya tiene cuenta (por ejemplo, un consultor que está
//   en otra empresa), se la añade; si no, recibe la invitación de Nagare y elige contraseña.
//   Invitar implica aprobar su cuenta: quien invita responde por ella.
// - Nadie se quita a sí mismo ni se baja de administrador (lo hace otro), y la empresa
//   nunca se queda sin ningún administrador.
// - Sacar a alguien de la empresa no borra su cuenta ni sus análisis.
import express from 'express'
import { supabaseConfigurado, getAdmin } from './supabase.js'
import { esAdminEmpresa, invalidarMembresias } from './empresas.js'

const T = 'nagare_miembros'
const ROLES = ['usuario', 'admin']
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Acceso a la base de datos: se puede sustituir en las pruebas
let dbFn = () => (supabaseConfigurado() ? getAdmin() : null)
export const _usarDb = (fn) => { dbFn = fn }
const db = () => dbFn()

export class GestionError extends Error {
  constructor(status, detalle) { super(detalle); this.status = status }
}

export const nombreDe = (p) => [p?.name, p?.surname].filter(Boolean).join(' ').trim()
const uuid = (v) => /^[0-9a-f-]{36}$/i.test(String(v || ''))
const ordenar = (lista) => lista.sort((a, b) => (a.nombre || a.email).localeCompare(b.nombre || b.email, 'es'))

// Adónde lleva el enlace de la invitación: la propia web si es conocida, si no la pública
const SITIO = () => (process.env.SITE_URL || 'https://nagare.aneker.es').replace(/\/$/, '')
const ORIGENES = [/^https:\/\/nagare\.aneker\.es$/, /^http:\/\/localhost:5180$/]
export const destinoInvitacion = (req) => {
  const o = req.get('Origin') || ''
  return `${ORIGENES.some(r => r.test(o)) ? o : SITIO()}/nueva-contrasena`
}

export function exigirAdmin(req) {
  if (!db()) throw new GestionError(409, 'La gestión de usuarios necesita Supabase.')
  if (!esAdminEmpresa(req)) throw new GestionError(403, 'Solo los administradores de la empresa gestionan sus usuarios.')
}

async function miembros(empresa) {
  const { data, error } = await db().from(T).select('user_id, rol, created_at').eq('empresa', empresa)
  if (error) throw new Error(error.message)
  return data
}

export async function perfiles(ids) {
  if (!ids.length) return []
  const { data, error } = await db().from('profiles').select('user_id, name, surname, email, approved, empresa_solicitada').in('user_id', ids)
  if (error) throw new Error(`No se pudieron leer los perfiles: ${error.message}`)
  return data
}

// Busca una cuenta por correo (en profiles, que copia el de auth.users)
export async function cuentaPorCorreo(email) {
  // ilike sin comodines: % y _ del correo se buscan tal cual
  const literal = email.replace(/[\\%_]/g, (c) => `\\${c}`)
  const { data, error } = await db().from('profiles').select('user_id, name, surname, email, approved').ilike('email', literal).limit(1)
  if (error) throw new Error(error.message)
  return data[0] || null
}

// Añade a una persona a una empresa (invitándola si no tiene cuenta). Lo usan esta
// pantalla y la de empresas del superadministrador.
export async function anadirPersona(req, empresa, { email, nombre, rol }) {
  const correo = String(email || '').trim().toLowerCase()
  if (!EMAIL_RE.test(correo) || correo.length > 254) throw new GestionError(400, 'Escribe un correo válido.')
  if (!ROLES.includes(rol)) throw new GestionError(400, 'Elige el papel: usuario o administrador.')

  let cuenta = await cuentaPorCorreo(correo)
  let invitado = false
  if (!cuenta) {
    const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean)
    const { data, error } = await db().auth.admin.inviteUserByEmail(correo, {
      redirectTo: destinoInvitacion(req),
      data: { name: partes[0] || '', surname: partes.slice(1).join(' ') }
    })
    if (error) {
      if (/rate limit/i.test(error.message)) throw new GestionError(429, 'Se han enviado demasiadas invitaciones seguidas. Espera unos minutos.')
      throw new GestionError(502, `No se pudo enviar la invitación: ${error.message}`)
    }
    invitado = true
    cuenta = { user_id: data.user.id, email: correo }
  } else {
    const { data: ya } = await db().from(T).select('rol').eq('user_id', cuenta.user_id).eq('empresa', empresa).maybeSingle()
    if (ya) throw new GestionError(409, `${correo} ya es de esta empresa.`)
  }

  // Quien invita responde por la cuenta: queda aprobada
  const { error: eAprobar } = await db().from('profiles').update({ approved: true, updated_at: new Date().toISOString() }).eq('user_id', cuenta.user_id)
  if (eAprobar) throw new Error(eAprobar.message)
  const { error } = await db().from(T).insert({ user_id: cuenta.user_id, empresa, rol })
  if (error) {
    if (error.code === '23505') throw new GestionError(409, `${correo} ya es de esta empresa.`)
    throw new Error(error.message)
  }
  invalidarMembresias(cuenta.user_id)
  return { userId: cuenta.user_id, email: correo, invitado }
}

export const rutas = express.Router()

const manejar = (fn) => (req, res) => fn(req, res).catch(e => {
  if (e instanceof GestionError) return res.status(e.status).json({ error: 'usuarios', detalle: e.message })
  console.error(e)
  res.status(500).json({ error: 'interno', detalle: e.message })
})

rutas.get('/', manejar(async (req, res) => {
  exigirAdmin(req)
  const lista = await miembros(req.empresa)
  const porId = new Map((await perfiles(lista.map(m => m.user_id))).map(p => [p.user_id, p]))
  const admins = lista.filter(m => m.rol === 'admin').length
  res.json(ordenar(lista.map(m => {
    const p = porId.get(m.user_id)
    const tuyo = m.user_id === req.userId
    const ultimoAdmin = m.rol === 'admin' && admins <= 1
    return {
      userId: m.user_id,
      email: p?.email || '',
      nombre: nombreDe(p),
      rol: m.rol,
      aprobado: !!p?.approved,
      desde: m.created_at,
      tuyo,
      // Motivos por los que no se puede cambiar su papel o sacarlo (vacío si se puede)
      bloqueoRol: tuyo ? 'No puedes cambiar tu propio papel: pídeselo a otro administrador.' : ultimoAdmin ? 'Tiene que quedar al menos un administrador.' : '',
      bloqueoQuitar: tuyo ? 'No puedes sacarte a ti mismo: pídeselo a otro administrador.' : ultimoAdmin ? 'Tiene que quedar al menos un administrador.' : ''
    }
  })))
}))

rutas.post('/', manejar(async (req, res) => {
  exigirAdmin(req)
  const r = await anadirPersona(req, req.empresa, { email: req.body?.email, nombre: req.body?.nombre, rol: req.body?.rol || 'usuario' })
  res.status(201).json(r)
}))

rutas.patch('/:userId', manejar(async (req, res) => {
  exigirAdmin(req)
  const { userId } = req.params
  const rol = req.body?.rol
  if (!uuid(userId)) throw new GestionError(400, 'Usuario no válido.')
  if (!ROLES.includes(rol)) throw new GestionError(400, 'Papel no válido.')
  if (userId === req.userId) throw new GestionError(400, 'No puedes cambiar tu propio papel: pídeselo a otro administrador.')
  const lista = await miembros(req.empresa)
  const m = lista.find(x => x.user_id === userId)
  if (!m) throw new GestionError(404, 'Esa persona no es de esta empresa.')
  if (m.rol === rol) return res.json({ userId, rol })
  if (m.rol === 'admin' && lista.filter(x => x.rol === 'admin').length <= 1) throw new GestionError(400, 'Tiene que quedar al menos un administrador.')
  const { error } = await db().from(T).update({ rol }).eq('user_id', userId).eq('empresa', req.empresa)
  if (error) throw new Error(error.message)
  invalidarMembresias(userId)
  res.json({ userId, rol })
}))

rutas.delete('/:userId', manejar(async (req, res) => {
  exigirAdmin(req)
  const { userId } = req.params
  if (!uuid(userId)) throw new GestionError(400, 'Usuario no válido.')
  if (userId === req.userId) throw new GestionError(400, 'No puedes sacarte a ti mismo: pídeselo a otro administrador.')
  const lista = await miembros(req.empresa)
  const m = lista.find(x => x.user_id === userId)
  if (!m) throw new GestionError(404, 'Esa persona no es de esta empresa.')
  if (m.rol === 'admin' && lista.filter(x => x.rol === 'admin').length <= 1) throw new GestionError(400, 'Tiene que quedar al menos un administrador.')
  const { error } = await db().from(T).delete().eq('user_id', userId).eq('empresa', req.empresa)
  if (error) throw new Error(error.message)
  invalidarMembresias(userId)
  res.status(204).end()
}))
