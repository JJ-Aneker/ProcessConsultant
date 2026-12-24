// Administradores del contexto de la compañía (tabla nagare_admins).
// Solo un administrador puede ver la lista, añadir o quitar. Reglas:
// - Solo se añaden usuarios con perfil aprobado.
// - Nadie se quita a sí mismo (lo hace otro administrador) y nunca se queda la empresa sin ninguno.
import express from 'express'
import { baseDatos, esAdmin, invalidarAdmin, EMPRESA } from './contexto.js'

const T_ADMINS = 'nagare_admins'
const db = () => baseDatos()

class AdminError extends Error {
  constructor(status, detalle) { super(detalle); this.status = status }
}

const nombreDe = (p) => [p?.name, p?.surname].filter(Boolean).join(' ').trim()
const uuid = (v) => /^[0-9a-f-]{36}$/i.test(String(v || ''))

async function exigirAdmin(req) {
  if (!db()) throw new AdminError(409, 'La gestión de administradores necesita Supabase.')
  if (!(await esAdmin(req.userId))) throw new AdminError(403, 'Solo los administradores pueden gestionar administradores.')
}

async function listaAdmins() {
  const { data, error } = await db().from(T_ADMINS).select('user_id, empresa, created_at').eq('empresa', EMPRESA)
  if (error) throw new Error(error.message)
  return data
}

async function perfiles() {
  const { data, error } = await db().from('profiles').select('user_id, name, surname, email, approved').limit(2000)
  if (error) throw new Error(`No se pudieron leer los perfiles: ${error.message}`)
  return data
}

export const rutas = express.Router()

const manejar = (fn) => (req, res) => fn(req, res).catch(e => {
  if (e instanceof AdminError) return res.status(e.status).json({ error: 'admins', detalle: e.message })
  console.error(e)
  res.status(500).json({ error: 'interno', detalle: e.message })
})

// Quién soy y si soy administrador (para mostrar u ocultar la entrada de menú)
rutas.get('/yo', manejar(async (req, res) => {
  res.json({ email: req.usuario, esAdmin: await esAdmin(req.userId), gestion: !!db() })
}))

rutas.get('/', manejar(async (req, res) => {
  await exigirAdmin(req)
  const [admins, ps] = await Promise.all([listaAdmins(), perfiles()])
  const porId = new Map(ps.map(p => [p.user_id, p]))
  const solo = admins.length <= 1
  res.json(admins
    .map(a => {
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
    })
    .sort((a, b) => (a.nombre || a.email).localeCompare(b.nombre || b.email, 'es')))
}))

// Usuarios aprobados que aún no son administradores
rutas.get('/candidatos', manejar(async (req, res) => {
  await exigirAdmin(req)
  const [admins, ps] = await Promise.all([listaAdmins(), perfiles()])
  const ya = new Set(admins.map(a => a.user_id))
  res.json(ps
    .filter(p => p.approved && !ya.has(p.user_id))
    .map(p => ({ userId: p.user_id, email: p.email || '', nombre: nombreDe(p) }))
    .sort((a, b) => (a.nombre || a.email).localeCompare(b.nombre || b.email, 'es')))
}))

rutas.post('/', manejar(async (req, res) => {
  await exigirAdmin(req)
  const userId = req.body?.userId
  if (!uuid(userId)) throw new AdminError(400, 'Elige un usuario.')
  const { data: p, error: e1 } = await db().from('profiles').select('user_id, approved').eq('user_id', userId).maybeSingle()
  if (e1) throw new Error(e1.message)
  if (!p) throw new AdminError(404, 'Ese usuario no existe.')
  if (!p.approved) throw new AdminError(400, 'Ese usuario aún no está aprobado.')
  const { error } = await db().from(T_ADMINS).insert({ user_id: userId, empresa: EMPRESA })
  if (error) {
    if (error.code === '23505') throw new AdminError(409, 'Ese usuario ya es administrador.')
    throw new Error(error.message)
  }
  invalidarAdmin(userId)
  res.status(201).json({ userId })
}))

rutas.delete('/:userId', manejar(async (req, res) => {
  await exigirAdmin(req)
  const { userId } = req.params
  if (!uuid(userId)) throw new AdminError(400, 'Usuario no válido.')
  if (userId === req.userId) throw new AdminError(400, 'No puedes quitarte a ti mismo: pídeselo a otro administrador.')
  const admins = await listaAdmins()
  if (!admins.some(a => a.user_id === userId)) throw new AdminError(404, 'Ese usuario no es administrador.')
  if (admins.length <= 1) throw new AdminError(400, 'Tiene que quedar al menos un administrador.')
  const { error } = await db().from(T_ADMINS).delete().eq('user_id', userId).eq('empresa', EMPRESA)
  if (error) throw new Error(error.message)
  invalidarAdmin(userId)
  res.status(204).end()
}))
