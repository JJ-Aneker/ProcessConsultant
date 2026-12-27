// Empresas y miembros (plan multiempresa).
// - Cada usuario pertenece a una o varias empresas (nagare_miembros), como «usuario» o «admin».
// - Los superadministradores (nagare_superadmins) entran en cualquier empresa activa como admin.
// - El navegador indica la empresa activa en la cabecera X-Empresa. Sin cabecera, la primera
//   de las suyas por nombre.
// - Sin Supabase (modo local) hay una sola empresa y nadie es administrador.
import { supabaseConfigurado, getAdmin } from './supabase.js'
import { configEmpresa } from '../src/config/empresaConfig.js'

export const EMPRESA_POR_DEFECTO = process.env.CONTEXTO_EMPRESA || 'canon-iberia'
const NOMBRE_POR_DEFECTO = 'Canon Iberia'

// Acceso a la base de datos: se puede sustituir en las pruebas
let dbFn = () => (supabaseConfigurado() ? getAdmin() : null)
export const _usarDb = (fn) => { dbFn = fn; cache.clear(); catalogo = null }
const db = () => dbFn()

export class EmpresaError extends Error {
  constructor(status, codigo, detalle) { super(detalle); this.status = status; this.codigo = codigo }
}

// ---- Catálogo de empresas (caché de 60 s: lleva la configuración, que los administradores
// cambian y en Vercel la lee otra instancia) ----
const TTL = 5 * 60 * 1000
const TTL_CATALOGO = 60 * 1000
let catalogo = null

export async function empresas({ fresco = false } = {}) {
  if (!fresco && catalogo && Date.now() - catalogo.t < TTL_CATALOGO) return catalogo.lista
  // «*»: la columna config llega con 004_config_empresa.sql; sin ella, la plantilla
  const { data, error } = await db().from('nagare_empresas').select('*').order('nombre')
  if (error) throw new Error(`No se pudieron leer las empresas: ${error.message}`)
  // limite_mensual_usd, perfil_inferencia y perfil_modelo llegan con 006_consumo.sql
  const lista = data.map(({ id, nombre, activa, config, limite_mensual_usd, perfil_inferencia, perfil_modelo }) => ({
    id, nombre, activa, config: config || {},
    limite_mensual_usd: limite_mensual_usd == null ? null : Number(limite_mensual_usd),
    perfil_inferencia: perfil_inferencia || null,
    perfil_modelo: perfil_modelo || null
  }))
  catalogo = { lista, t: Date.now() }
  return lista
}

export const invalidarEmpresas = () => { catalogo = null }

// Configuración efectiva de una empresa (listas, matriz, herramientas de IA…)
export async function configDe(id, nombre) {
  if (!db()) return configEmpresa(id, nombre)
  const e = (await empresas()).find(x => x.id === id)
  return configEmpresa(id, nombre || e?.nombre, e?.config)
}

// ---- Membresías de un usuario (caché de 5 min) ----
const cache = new Map()

export async function membresias(userId) {
  const c = cache.get(userId)
  if (c && Date.now() - c.t < TTL) return c.m
  const [mi, sa, cat] = await Promise.all([
    db().from('nagare_miembros').select('empresa, rol').eq('user_id', userId),
    db().from('nagare_superadmins').select('user_id').eq('user_id', userId).maybeSingle(),
    empresas()
  ])
  if (mi.error) throw new Error(`No se pudieron leer tus empresas: ${mi.error.message}`)
  // Una empresa recién creada (quizá en otra instancia) aún no está en el catálogo
  const lista = mi.data.some(x => !cat.some(e => e.id === x.empresa)) ? await empresas({ fresco: true }) : cat
  const porId = new Map(lista.map(e => [e.id, e]))
  const m = {
    superadmin: !sa.error && !!sa.data,
    empresas: mi.data
      .map(x => ({ ...porId.get(x.empresa), rol: x.rol }))
      .filter(e => e.id && e.activa)
      .map(({ id, nombre, rol }) => ({ id, nombre, rol }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  }
  cache.set(userId, { m, t: Date.now() })
  return m
}

// Tras cambiar miembros o papeles. En Vercel, otras instancias lo ven en 5 min como mucho.
export const invalidarMembresias = (userId) => (userId ? cache.delete(userId) : cache.clear())

// Empresa activa de la petición: { id, nombre, rol } o lanza EmpresaError
export async function resolverEmpresa(userId, pedida) {
  const m = await membresias(userId)
  const id = String(pedida || '').trim()
  if (id) {
    const propia = m.empresas.find(e => e.id === id)
    if (propia) return propia
    if (m.superadmin) {
      const e = (await empresas()).find(x => x.id === id && x.activa)
      if (e) return { id: e.id, nombre: e.nombre, rol: 'admin' }
    }
    throw new EmpresaError(403, 'empresa', 'No perteneces a esa empresa. Elige otra.')
  }
  if (m.empresas.length) return m.empresas[0]
  if (m.superadmin) {
    const e = (await empresas()).find(x => x.activa)
    if (e) return { id: e.id, nombre: e.nombre, rol: 'admin' }
  }
  throw new EmpresaError(403, 'sin_empresa', 'Tu cuenta aún no está en ninguna empresa. Pide acceso al administrador de la tuya.')
}

// Middleware, detrás de requireUsuario: deja en req.empresa, req.empresaNombre y req.rol
export async function requireEmpresa(req, res, next) {
  try {
    if (!db() || !req.userId) {
      req.empresa = EMPRESA_POR_DEFECTO
      req.empresaNombre = NOMBRE_POR_DEFECTO
      req.rol = 'usuario'
      req.config = configEmpresa(EMPRESA_POR_DEFECTO, NOMBRE_POR_DEFECTO)
      return next()
    }
    const e = await resolverEmpresa(req.userId, req.get('X-Empresa'))
    req.empresa = e.id
    req.empresaNombre = e.nombre
    req.rol = e.rol
    req.config = await configDe(e.id, e.nombre)
    next()
  } catch (e) {
    if (e instanceof EmpresaError) return res.status(e.status).json({ error: e.codigo, detalle: e.message })
    console.error(e)
    res.status(500).json({ error: 'interno', detalle: e.message })
  }
}

export const esAdminEmpresa = (req) => req.rol === 'admin'

// Para la cabecera de la app: quién soy, mis empresas y cuál está activa.
// No falla si el usuario aún no tiene empresa (lo dice «empresa: null»).
export async function quienSoy(req) {
  if (!db() || !req.userId) {
    return {
      email: req.usuario, superadmin: false, gestion: false,
      empresas: [{ id: EMPRESA_POR_DEFECTO, nombre: NOMBRE_POR_DEFECTO, rol: 'usuario' }],
      empresa: { id: EMPRESA_POR_DEFECTO, nombre: NOMBRE_POR_DEFECTO, rol: 'usuario' },
      esAdmin: false,
      config: configEmpresa(EMPRESA_POR_DEFECTO, NOMBRE_POR_DEFECTO)
    }
  }
  const m = await membresias(req.userId)
  let empresa = null
  try {
    empresa = await resolverEmpresa(req.userId, req.get('X-Empresa'))
  } catch (e) {
    if (!(e instanceof EmpresaError)) throw e
    // La empresa pedida ya no es suya: se queda con la primera que tenga
    if (e.codigo === 'empresa') empresa = await resolverEmpresa(req.userId, null).catch(() => null)
  }
  // El superadministrador puede entrar en todas las empresas activas
  const lista = m.superadmin
    ? (await empresas()).filter(e => e.activa).map(e => m.empresas.find(x => x.id === e.id) || { id: e.id, nombre: e.nombre, rol: 'admin' })
    : m.empresas
  const config = empresa ? await configDe(empresa.id, empresa.nombre) : null
  return { email: req.usuario, superadmin: m.superadmin, gestion: true, empresas: lista, empresa, esAdmin: empresa?.rol === 'admin', config }
}
