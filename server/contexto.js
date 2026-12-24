// Contexto de compañía (mejora 8).
// - La versión vigente vive en Supabase (nagare_contexto_versiones, la de «version» más alta).
// - Si no hay Supabase o aún no hay versiones, se usa el archivo .md, en solo lectura.
// - Los administradores (nagare_admins) lo editan; cualquier usuario aprobado lo ve y propone cambios.
import { ROOT } from './env.js'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { supabaseConfigurado, getAdmin } from './supabase.js'
import {
  parsearMarkdown, componerMarkdown, validarSecciones, medir, sanear, LIMITE_POR_DEFECTO
} from '../src/utils/contextoMd.js'

export { componerMarkdown, sanear }

export const EMPRESA = process.env.CONTEXTO_EMPRESA || 'canon-iberia'
export const limite = () => Number(process.env.CONTEXTO_MAX_CARACTERES) || LIMITE_POR_DEFECTO

const T_VERSIONES = 'nagare_contexto_versiones'
const T_PROPUESTAS = 'nagare_contexto_propuestas'
const T_ADMINS = 'nagare_admins'

// Acceso a la base de datos: se puede sustituir en las pruebas
let dbFn = () => (supabaseConfigurado() ? getAdmin() : null)
export const _usarDb = (fn) => { dbFn = fn; cache.clear(); admins.clear() }
const db = () => dbFn()
// Lo usa también la gestión de administradores (server/admins.js)
export const baseDatos = db

export class ContextoError extends Error {
  constructor(status, detalle, extra = {}) { super(detalle); this.status = status; this.extra = extra }
}
const SIN_SUPABASE = 'La edición del contexto necesita Supabase.'

// ---- Archivo (respaldo y modo local) ----
const NOMBRE_ARCHIVO = process.env.CONTEXTO_EMPRESA_PATH || 'documents/Contexto de empresa Canon Iberia.md'
const rutaArchivo = () => [path.resolve(ROOT, NOMBRE_ARCHIVO), path.resolve(process.cwd(), NOMBRE_ARCHIVO)].find(p => fs.existsSync(p))

function desdeArchivo() {
  const ruta = rutaArchivo()
  if (!ruta) return null
  return {
    empresa: EMPRESA,
    secciones: parsearMarkdown(fs.readFileSync(ruta, 'utf8')),
    version: null,
    fecha: fs.statSync(ruta).mtime.toISOString(),
    editado_por: null,
    comentario: null,
    origen: 'archivo'
  }
}

// ---- Versión vigente, con caché de 60 s ----
const TTL = 60 * 1000
const cache = new Map()
let avisado = false

const deFila = (f) => ({
  empresa: f.empresa,
  secciones: f.secciones,
  version: f.version,
  fecha: f.created_at,
  editado_por: f.creado_por_email || null,
  comentario: f.comentario || null,
  origen: 'supabase'
})

async function vigenteDb(empresa) {
  const { data, error } = await db().from(T_VERSIONES)
    .select('*').eq('empresa', empresa).order('version', { ascending: false }).limit(1).maybeSingle()
  if (error) throw new Error(error.message)
  return data ? deFila(data) : null
}

// Devuelve { secciones, version, fecha, editado_por, origen, markdown, caracteres, tokens, limite } o null
export async function obtenerContexto(empresa = EMPRESA, { fresco = false } = {}) {
  const c = cache.get(empresa)
  if (!fresco && c && Date.now() - c.t < TTL) return c.ctx
  let ctx = null
  if (db()) {
    try {
      ctx = await vigenteDb(empresa)
      avisado = false
    } catch (e) {
      // Sin la migración (o con Supabase caído) se sigue con el archivo
      if (!avisado) { console.error(`Contexto: no se pudo leer Supabase (${e.message}); se usa el archivo.`); avisado = true }
    }
  }
  ctx = ctx || desdeArchivo()
  if (ctx) {
    ctx.markdown = componerMarkdown(ctx.secciones)
    Object.assign(ctx, medir(ctx.secciones, limite()))
  }
  cache.set(empresa, { ctx, t: Date.now() })
  return ctx
}

export const invalidarCache = (empresa = EMPRESA) => cache.delete(empresa)

// ---- Administradores ----
const admins = new Map()
const TTL_ADMIN = 5 * 60 * 1000

export async function esAdmin(userId, empresa = EMPRESA) {
  if (!userId || !db()) return false
  const clave = `${userId}:${empresa}`
  const c = admins.get(clave)
  if (c && Date.now() - c.t < TTL_ADMIN) return c.ok
  const { data, error } = await db().from(T_ADMINS).select('user_id, empresa').eq('user_id', userId).maybeSingle()
  // Sin la tabla nadie es administrador (la API devuelve 403, no 500)
  const ok = !error && !!data && data.empresa === empresa
  admins.set(clave, { ok, t: Date.now() })
  return ok
}

// Tras añadir o quitar un administrador. En Vercel, otras instancias lo ven en 5 min como mucho.
export const invalidarAdmin = (userId) => {
  for (const k of admins.keys()) if (k.startsWith(`${userId}:`)) admins.delete(k)
}

// ---- Escritura ----
function exigirDb() { if (!db()) throw new ContextoError(409, SIN_SUPABASE) }

async function exigirAdmin(req) {
  exigirDb()
  if (!(await esAdmin(req.userId))) throw new ContextoError(403, 'Solo los administradores pueden cambiar el contexto de la compañía.')
}

async function insertarVersion(req, empresa, version, secciones, comentario) {
  const { data, error } = await db().from(T_VERSIONES).insert({
    empresa, version, secciones, comentario,
    creado_por: req.userId || null, creado_por_email: req.usuario || null
  }).select('*').single()
  if (error) {
    if (error.code === '23505') throw new ContextoError(409, 'Alguien ha cambiado el contexto mientras editabas.')
    throw new Error(error.message)
  }
  invalidarCache(empresa)
  return deFila(data)
}

// La versión vigente real (sin caché) para comprobar conflictos
async function versionActual(empresa) {
  const v = await vigenteDb(empresa).catch(e => { throw new ContextoError(500, `No se pudo leer el historial: ${e.message}`) })
  return v?.version || 0
}

function comprobarTamano(secciones) {
  const m = medir(secciones, limite())
  if (m.caracteres > m.limite) {
    throw new ContextoError(400, `El contexto ocupa ${m.caracteres.toLocaleString('es-ES')} caracteres y el máximo es ${m.limite.toLocaleString('es-ES')}. Acórtalo antes de guardar.`, { caracteres: m.caracteres, limite: m.limite })
  }
}

// ---- Respuestas ----
async function respuestaVigente(req) {
  const ctx = await obtenerContexto()
  if (!ctx) throw new ContextoError(500, 'No se encuentra el contexto de empresa en el servidor.')
  return {
    empresa: ctx.empresa,
    secciones: ctx.secciones,
    version: ctx.version,
    fecha: ctx.fecha,
    editado_por: ctx.editado_por,
    comentario: ctx.comentario,
    caracteres: ctx.caracteres,
    tokens: ctx.tokens,
    limite: ctx.limite,
    origen: ctx.origen,
    edicion: !!db(),
    puedeEditar: await esAdmin(req.userId)
  }
}

const entero = (v) => (/^\d{1,6}$/.test(String(v)) ? Number(v) : null)

// ---- Rutas (montadas en /api/contexto, detrás de requireUsuario) ----
export const rutas = express.Router()

const manejar = (fn) => (req, res) => fn(req, res).catch(e => {
  if (e instanceof ContextoError) return res.status(e.status).json({ error: 'contexto', detalle: e.message, ...e.extra })
  console.error(e)
  res.status(500).json({ error: 'interno', detalle: e.message })
})

rutas.get('/', manejar(async (req, res) => res.json(await respuestaVigente(req))))

rutas.get('/versiones', manejar(async (req, res) => {
  if (!db()) return res.json([])
  const { data, error } = await db().from(T_VERSIONES)
    .select('version, created_at, creado_por_email, comentario, secciones')
    .eq('empresa', EMPRESA).order('version', { ascending: false }).limit(200)
  if (error) return res.json([])
  res.json(data.map(v => ({
    version: v.version, fecha: v.created_at, autor: v.creado_por_email, comentario: v.comentario,
    caracteres: medir(v.secciones).caracteres
  })))
}))

rutas.get('/versiones/:v', manejar(async (req, res) => {
  exigirDb()
  const v = entero(req.params.v)
  if (!v) throw new ContextoError(400, 'Versión no válida.')
  const { data, error } = await db().from(T_VERSIONES).select('*').eq('empresa', EMPRESA).eq('version', v).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new ContextoError(404, `No existe la versión ${v}.`)
  const f = deFila(data)
  res.json({ ...f, ...medir(f.secciones, limite()) })
}))

rutas.put('/', manejar(async (req, res) => {
  await exigirAdmin(req)
  const { secciones, comentario, versionBase } = req.body || {}
  const com = String(comentario || '').trim()
  if (!com) throw new ContextoError(400, 'Escribe un comentario breve del cambio.')
  if (com.length > 300) throw new ContextoError(400, 'El comentario es demasiado largo (máximo 300 caracteres).')
  const v = validarSecciones(secciones)
  if (v.errores.length) throw new ContextoError(400, v.errores[0], { errores: v.errores })
  comprobarTamano(v.secciones)
  const actual = await versionActual(EMPRESA)
  if ((Number(versionBase) || 0) !== actual) {
    throw new ContextoError(409, 'Alguien ha cambiado el contexto mientras editabas.', { version: actual })
  }
  const nueva = await insertarVersion(req, EMPRESA, actual + 1, v.secciones, com)
  res.status(201).json({ version: nueva.version, fecha: nueva.fecha })
}))

rutas.post('/restaurar/:v', manejar(async (req, res) => {
  await exigirAdmin(req)
  const v = entero(req.params.v)
  if (!v) throw new ContextoError(400, 'Versión no válida.')
  const { data, error } = await db().from(T_VERSIONES).select('secciones').eq('empresa', EMPRESA).eq('version', v).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new ContextoError(404, `No existe la versión ${v}.`)
  comprobarTamano(data.secciones)
  const actual = await versionActual(EMPRESA)
  const nueva = await insertarVersion(req, EMPRESA, actual + 1, data.secciones, `Restaurada la versión ${v}`)
  res.status(201).json({ version: nueva.version, fecha: nueva.fecha })
}))

rutas.post('/propuestas', manejar(async (req, res) => {
  exigirDb()
  const seccionId = String(req.body?.seccionId || '').trim()
  const texto = String(req.body?.texto || '').trim()
  if (!/^[a-z0-9-]{1,60}$/.test(seccionId)) throw new ContextoError(400, 'Indica la sección.')
  if (texto.length < 3) throw new ContextoError(400, 'Escribe qué cambiarías.')
  if (texto.length > 4000) throw new ContextoError(400, 'La propuesta es demasiado larga (máximo 4000 caracteres).')
  const { data, error } = await db().from(T_PROPUESTAS).insert({
    empresa: EMPRESA, seccion_id: seccionId, texto,
    propuesto_por: req.userId || null, propuesto_por_email: req.usuario || null
  }).select('id').single()
  if (error) throw new Error(error.message)
  res.status(201).json({ id: data.id })
}))

rutas.get('/propuestas', manejar(async (req, res) => {
  await exigirAdmin(req)
  const { data, error } = await db().from(T_PROPUESTAS)
    .select('id, seccion_id, texto, propuesto_por_email, created_at')
    .eq('empresa', EMPRESA).eq('estado', 'pendiente').order('created_at', { ascending: false }).limit(200)
  if (error) throw new Error(error.message)
  res.json(data.map(p => ({ id: p.id, seccionId: p.seccion_id, texto: p.texto, autor: p.propuesto_por_email, fecha: p.created_at })))
}))

rutas.post('/propuestas/:id', manejar(async (req, res) => {
  await exigirAdmin(req)
  const estado = req.body?.estado
  if (!['aplicada', 'descartada'].includes(estado)) throw new ContextoError(400, 'Estado no válido.')
  if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) throw new ContextoError(400, 'Propuesta no válida.')
  const { data, error } = await db().from(T_PROPUESTAS)
    .update({ estado, resuelto_por: req.userId || null, resuelto_at: new Date().toISOString() })
    .eq('id', req.params.id).eq('empresa', EMPRESA).eq('estado', 'pendiente').select('id').maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new ContextoError(404, 'La propuesta no existe o ya está resuelta.')
  res.json({ id: data.id, estado })
}))
