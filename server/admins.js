// Administradores de la empresa activa (nagare_miembros con rol «admin»).
// Solo un administrador de la empresa (o un superadministrador) puede ver la lista, añadir o
// quitar. Reglas:
// - Solo se nombra administrador a quien ya es miembro de la empresa, con perfil aprobado.
// - Nadie se quita a sí mismo (lo hace otro administrador) y nunca se queda la empresa sin ninguno.
// - Quitar a un administrador no lo saca de la empresa: vuelve a ser usuario.
import express from 'express'
import { supabaseConfigurado, getAdmin } from './supabase.js'
import { esAdminEmpresa, invalidarMembresias } from './empresas.js'

const T_MIEMBROS = 'nagare_miembros'

// Acceso a la base de datos: se puede sustituir en las pruebas
let dbFn = () => (supabaseConfigurado() ? getAdmin() : null)
export const _usarDb = (fn) => { dbFn = fn }
const db = () => dbFn()

class AdminError extends Error {
  constructor(status, detalle) { super(detalle); this.status = status }
}

const nombreDe = (p) => [p?.name, p?.surname].filter(Boolean).join(' ').trim()
const uuid = (v) => /^[0-9a-f-]{36}$/i.test(String(v || ''))
const ordenar = (lista) => lista.sort((a, b) => (a.nombre || a.email).localeCompare(b.nombre || b.email, 'es'))

function exigirAdmin(req) {
  if (!db()) throw new AdminError(409, 'La gestión de administradores necesita Supabase.')
  if (!esAdminEmpresa(req)) throw new AdminError(403, 'Solo los administradores pueden gestionar administradores.')
}

async function miembros(empresa) {
  const { data, error } = await db().from(T_MIEMBROS).select('user_id, rol, created_at').eq('empresa', empresa)
  if (error) throw new Error(error.message)
  return data
}

async function perfiles(ids) {
  if (!ids.length) return []
  const { data, error } = await db().from('profiles').select('user_id, name, surname, email, approved').in('user_id', ids)
  if (error) throw new Error(`No se pudieron leer los perfiles: ${error.message}`)
  return data
}

export const rutas = express.Router()

const manejar = (fn) => (req, res) => fn(req, res).catch(e => {
  if (e instanceof AdminError) return res.status(e.status).json({ error: 'admins', detalle: e.message })
  console.error(e)
  res.status(500).json({ error: 'interno', detalle: e.message })
})

// Compatibilidad con la web anterior: ahora es /api/yo
rutas.get('/yo', manejar(async (req, res) => {
  res.json({ email: req.usuario, esAdmin: esAdminEmpresa(req), gestion: !!db() })
}))

rutas.get('/', manejar(async (req, res) => {
  exigirAdmin(req)
  const admins = (await miembros(req.empresa)).filter(m => m.rol === 'admin')
  const porId = new Map((await perfiles(admins.map(a => a.user_id))).map(p => [p.user_id, p]))
  const solo = admins.length <= 1
  res.json(ordenar(admins.map(a => {
    const p = porId.get(a.user_id)
    const tuyo = a.user_id === req.userId
    return {
      userId: a.user_id,
      email: p?.email || '',
      nombre: nombreDe(p),
      aprobado: !!p?.approved,
      desde: a.created_at,
      tuyo,
      // Motivo por el que no se puede quitar (vacío si se puede)
      bloqueo: tuyo ? 'No puedes quitarte a ti mismo: pídeselo a otro administrador.' : solo ? 'Tiene que quedar al menos un administrador.' : ''
    }
  })))
}))

// Miembros aprobados de la empresa que aún no son administradores
rutas.get('/candidatos', manejar(async (req, res) => {
  exigirAdmin(req)
  const usuarios = (await miembros(req.empresa)).filter(m => m.rol !== 'admin')
  const ps = await perfiles(usuarios.map(u => u.user_id))
  res.json(ordenar(ps
    .filter(p => p.approved)
    .map(p => ({ userId: p.user_id, email: p.email || '', nombre: nombreDe(p) }))))
}))

rutas.post('/', manejar(async (req, res) => {
  exigirAdmin(req)
  const userId = req.body?.userId
  if (!uuid(userId)) throw new AdminError(400, 'Elige un usuario.')
  const m = (await miembros(req.empresa)).find(x => x.user_id === userId)
  if (!m) throw new AdminError(404, 'Ese usuario no es de esta empresa.')
  if (m.rol === 'admin') throw new AdminError(409, 'Ese usuario ya es administrador.')
  const [p] = await perfiles([userId])
  if (!p?.approved) throw new AdminError(400, 'Ese usuario aún no está aprobado.')
  const { error } = await db().from(T_MIEMBROS).update({ rol: 'admin' }).eq('user_id', userId).eq('empresa', req.empresa)
  if (error) throw new Error(error.message)
  invalidarMembresias(userId)
  res.status(201).json({ userId })
}))

rutas.delete('/:userId', manejar(async (req, res) => {
  exigirAdmin(req)
  const { userId } = req.params
  if (!uuid(userId)) throw new AdminError(400, 'Usuario no válido.')
  if (userId === req.userId) throw new AdminError(400, 'No puedes quitarte a ti mismo: pídeselo a otro administrador.')
  const admins = (await miembros(req.empresa)).filter(m => m.rol === 'admin')
  if (!admins.some(a => a.user_id === userId)) throw new AdminError(404, 'Ese usuario no es administrador.')
  if (admins.length <= 1) throw new AdminError(400, 'Tiene que quedar al menos un administrador.')
  const { error } = await db().from(T_MIEMBROS).update({ rol: 'usuario' }).eq('user_id', userId).eq('empresa', req.empresa)
  if (error) throw new Error(error.message)
  invalidarMembresias(userId)
  res.status(204).end()
}))
