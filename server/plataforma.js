// Gestión de la plataforma: empresas y solicitudes de acceso. Solo superadministradores.
// - Empresas: crear (con su primer administrador, invitado por correo), renombrar,
//   activar y desactivar. Una empresa desactivada no aparece a nadie, pero no se borra nada.
// - Solicitudes de acceso: cuentas creadas desde «Solicitar acceso» que aún no están en
//   ninguna empresa. Se asignan a una empresa (y quedan aprobadas) o se rechazan (se borra
//   la cuenta, que no tiene nada).
import express from 'express'
import { supabaseConfigurado, getAdmin } from './supabase.js'
import { membresias, invalidarEmpresas, invalidarMembresias } from './empresas.js'
import { GestionError, anadirPersona, nombreDe } from './miembros.js'
import { consumoDelMes, fichaConsumo, mesActual } from './consumo.js'
import { crearPerfil, borrarPerfil, PerfilError } from './perfiles.js'
import { modelId } from './bedrock.js'

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const uuid = (v) => /^[0-9a-f-]{36}$/i.test(String(v || ''))

let dbFn = () => (supabaseConfigurado() ? getAdmin() : null)
export const _usarDb = (fn) => { dbFn = fn }
const db = () => dbFn()

async function exigirSuperadmin(req) {
  if (!db() || !req.userId) throw new GestionError(409, 'La gestión de empresas necesita Supabase.')
  if (!(await membresias(req.userId)).superadmin) throw new GestionError(403, 'Solo los superadministradores gestionan empresas.')
}

async function leer(tabla, columnas, filtro = (q) => q) {
  const { data, error } = await filtro(db().from(tabla).select(columnas)).limit(10000)
  if (error) throw new Error(error.message)
  return data
}

export const rutas = express.Router()

const manejar = (fn) => (req, res) => fn(req, res).catch(e => {
  if (e instanceof GestionError) return res.status(e.status).json({ error: 'plataforma', detalle: e.message })
  if (e instanceof PerfilError) return res.status(502).json({ error: 'perfil', detalle: e.message })
  console.error(e)
  res.status(500).json({ error: 'interno', detalle: e.message })
})

rutas.get('/empresas', manejar(async (req, res) => {
  await exigirSuperadmin(req)
  const [empresas, miembros, analisis, consumo] = await Promise.all([
    leer('nagare_empresas', 'id, nombre, activa, created_at, limite_mensual_usd, perfil_inferencia, perfil_modelo', q => q.order('nombre')),
    leer('nagare_miembros', 'empresa, rol'),
    leer('pc_expedientes', 'empresa'),
    consumoDelMes()
  ])
  const cuenta = (lista, f) => lista.filter(f).length
  res.json(empresas.map(e => ({
    id: e.id,
    nombre: e.nombre,
    activa: e.activa,
    creada: e.created_at,
    usuarios: cuenta(miembros, m => m.empresa === e.id),
    administradores: cuenta(miembros, m => m.empresa === e.id && m.rol === 'admin'),
    analisis: cuenta(analisis, a => a.empresa === e.id),
    consumoMes: consumo[e.id] || { coste_usd: 0, llamadas: 0 },
    limite: e.limite_mensual_usd == null ? null : Number(e.limite_mensual_usd),
    perfil: !!e.perfil_inferencia
  })))
}))

rutas.post('/empresas', manejar(async (req, res) => {
  await exigirSuperadmin(req)
  const nombre = String(req.body?.nombre || '').trim()
  const id = String(req.body?.id || '').trim().toLowerCase()
  if (nombre.length < 2 || nombre.length > 120) throw new GestionError(400, 'Escribe el nombre de la empresa (de 2 a 120 caracteres).')
  if (!ID_RE.test(id) || id.length > 60) throw new GestionError(400, 'El identificador solo puede tener minúsculas, números y guiones (por ejemplo, «acme-iberia»).')
  const { error } = await db().from('nagare_empresas').insert({ id, nombre })
  if (error) {
    if (error.code === '23505') throw new GestionError(409, `Ya existe una empresa con el identificador «${id}».`)
    throw new Error(error.message)
  }
  invalidarEmpresas()
  // Primer administrador (opcional): se le invita por correo
  let admin = null
  if (req.body?.adminEmail) {
    try {
      admin = await anadirPersona(req, id, { email: req.body.adminEmail, nombre: req.body.adminNombre, rol: 'admin' })
    } catch (e) {
      // La empresa queda creada; se avisa de lo que ha fallado con el administrador
      return res.status(201).json({ id, nombre, aviso: `Empresa creada, pero no se pudo añadir al administrador: ${e.message}` })
    }
  }
  res.status(201).json({ id, nombre, admin })
}))

rutas.patch('/empresas/:id', manejar(async (req, res) => {
  await exigirSuperadmin(req)
  const cambios = {}
  if (req.body?.nombre !== undefined) {
    const nombre = String(req.body.nombre).trim()
    if (nombre.length < 2 || nombre.length > 120) throw new GestionError(400, 'Escribe el nombre de la empresa (de 2 a 120 caracteres).')
    cambios.nombre = nombre
  }
  if (req.body?.activa !== undefined) cambios.activa = !!req.body.activa
  if (req.body?.limite !== undefined) {
    const l = req.body.limite
    if (l !== null && !(typeof l === 'number' && Number.isFinite(l) && l >= 0 && l <= 100000)) throw new GestionError(400, 'El límite tiene que ser un importe en dólares entre 0 y 100 000, o ninguno.')
    cambios.limite_mensual_usd = l === null ? null : Math.round(l * 100) / 100
  }
  if (!Object.keys(cambios).length) throw new GestionError(400, 'No hay cambios.')
  const { data, error } = await db().from('nagare_empresas').update(cambios).eq('id', req.params.id).select('id, nombre, activa').maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new GestionError(404, 'Esa empresa no existe.')
  invalidarEmpresas()
  invalidarMembresias()
  res.json(data)
}))

// ---- Ficha de una empresa: consumo de IA, límite y perfil de inferencia ----
const MES_RE = /^\d{4}-\d{2}-01$/

async function empresaDe(id) {
  const { data, error } = await db().from('nagare_empresas')
    .select('id, nombre, activa, created_at, limite_mensual_usd, perfil_inferencia, perfil_modelo').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new GestionError(404, 'Esa empresa no existe.')
  return data
}

const perfilDe = (e) => (e.perfil_inferencia
  ? { arn: e.perfil_inferencia, modelo: e.perfil_modelo, vigente: e.perfil_modelo === modelId() }
  : null)

rutas.get('/empresas/:id/consumo', manejar(async (req, res) => {
  await exigirSuperadmin(req)
  const e = await empresaDe(req.params.id)
  const mes = MES_RE.test(String(req.query.mes || '')) ? req.query.mes : mesActual()
  const ficha = await fichaConsumo(e.id, { mes })
  res.json({
    empresa: { id: e.id, nombre: e.nombre, activa: e.activa, creada: e.created_at },
    limite: e.limite_mensual_usd == null ? null : Number(e.limite_mensual_usd),
    perfil: perfilDe(e),
    modeloActual: modelId(),
    mesActual: mesActual(),
    ...ficha
  })
}))

// Crea (o vuelve a crear, p. ej. tras cambiar de modelo) el perfil de inferencia
rutas.post('/empresas/:id/perfil', manejar(async (req, res) => {
  await exigirSuperadmin(req)
  const e = await empresaDe(req.params.id)
  const nuevo = await crearPerfil(e.id)
  const { error } = await db().from('nagare_empresas').update({ perfil_inferencia: nuevo.arn, perfil_modelo: nuevo.modelo }).eq('id', e.id)
  if (error) {
    await borrarPerfil(nuevo.arn).catch(() => {})
    throw new Error(error.message)
  }
  // El anterior ya no se usa
  if (e.perfil_inferencia) await borrarPerfil(e.perfil_inferencia).catch(err => console.error('[perfil] no se pudo borrar el anterior:', err.message))
  invalidarEmpresas()
  res.status(201).json({ perfil: { arn: nuevo.arn, modelo: nuevo.modelo, vigente: true } })
}))

// Deja de usar el perfil (las llamadas vuelven a ir por el modelo de Nagare) y lo borra en AWS
rutas.delete('/empresas/:id/perfil', manejar(async (req, res) => {
  await exigirSuperadmin(req)
  const e = await empresaDe(req.params.id)
  const { error } = await db().from('nagare_empresas').update({ perfil_inferencia: null, perfil_modelo: null }).eq('id', e.id)
  if (error) throw new Error(error.message)
  invalidarEmpresas()
  if (e.perfil_inferencia) await borrarPerfil(e.perfil_inferencia).catch(err => console.error('[perfil] no se pudo borrar:', err.message))
  res.status(204).end()
}))

// Personas de una empresa cualquiera (para añadir su primer administrador desde aquí)
rutas.post('/empresas/:id/miembros', manejar(async (req, res) => {
  await exigirSuperadmin(req)
  const { data: e } = await db().from('nagare_empresas').select('id').eq('id', req.params.id).maybeSingle()
  if (!e) throw new GestionError(404, 'Esa empresa no existe.')
  const r = await anadirPersona(req, e.id, { email: req.body?.email, nombre: req.body?.nombre, rol: req.body?.rol || 'admin' })
  res.status(201).json(r)
}))

// Cuentas pendientes: sin aprobar y sin ninguna empresa
rutas.get('/solicitudes', manejar(async (req, res) => {
  await exigirSuperadmin(req)
  const [pendientes, miembros] = await Promise.all([
    leer('profiles', 'user_id, email, name, surname, empresa_solicitada, created_at', q => q.eq('approved', false).order('created_at', { ascending: false })),
    leer('nagare_miembros', 'user_id')
  ])
  const conEmpresa = new Set(miembros.map(m => m.user_id))
  res.json(pendientes.filter(p => !conEmpresa.has(p.user_id)).map(p => ({
    userId: p.user_id, email: p.email || '', nombre: nombreDe(p), empresa: p.empresa_solicitada || '', fecha: p.created_at
  })))
}))

rutas.post('/solicitudes/:userId', manejar(async (req, res) => {
  await exigirSuperadmin(req)
  const { userId } = req.params
  if (!uuid(userId)) throw new GestionError(400, 'Solicitud no válida.')
  const { data: p } = await db().from('profiles').select('email').eq('user_id', userId).maybeSingle()
  if (!p?.email) throw new GestionError(404, 'Esa solicitud ya no existe.')
  const empresa = String(req.body?.empresa || '')
  const { data: e } = await db().from('nagare_empresas').select('id').eq('id', empresa).maybeSingle()
  if (!e) throw new GestionError(400, 'Elige una empresa.')
  const r = await anadirPersona(req, e.id, { email: p.email, rol: req.body?.rol || 'usuario' })
  res.json(r)
}))

rutas.delete('/solicitudes/:userId', manejar(async (req, res) => {
  await exigirSuperadmin(req)
  const { userId } = req.params
  if (!uuid(userId)) throw new GestionError(400, 'Solicitud no válida.')
  const [{ data: p }, { data: m }] = await Promise.all([
    db().from('profiles').select('approved').eq('user_id', userId).maybeSingle(),
    db().from('nagare_miembros').select('empresa').eq('user_id', userId).limit(1)
  ])
  // Solo se borran cuentas pendientes de verdad: sin aprobar y sin empresa
  if (!p || p.approved || m?.length) throw new GestionError(400, 'Esa cuenta ya no está pendiente.')
  const { error } = await db().auth.admin.deleteUser(userId)
  if (error) throw new Error(error.message)
  res.status(204).end()
}))
