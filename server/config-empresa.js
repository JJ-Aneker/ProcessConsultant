// Configuración de la empresa activa (listas de los formularios, de quién depende, qué IA
// tiene aprobada, datos del Word). Ver src/config/empresaConfig.js.
// La leen todos los miembros; la cambian sus administradores (y los superadministradores,
// que entran en cualquier empresa como administradores).
import express from 'express'
import { supabaseConfigurado, getAdmin } from './supabase.js'
import { esAdminEmpresa, empresas, invalidarEmpresas, configDe } from './empresas.js'
import { limpiarConfig, plantillaEmpresa } from '../src/config/empresaConfig.js'

let dbFn = () => (supabaseConfigurado() ? getAdmin() : null)
export const _usarDb = (fn) => { dbFn = fn }
const db = () => dbFn()

export const rutas = express.Router()

const manejar = (fn) => (req, res) => fn(req, res).catch(e => {
  console.error(e)
  res.status(500).json({ error: 'interno', detalle: e.message })
})

async function respuesta(req) {
  const guardada = db() ? ((await empresas()).find(e => e.id === req.empresa)?.config || {}) : {}
  return {
    empresa: { id: req.empresa, nombre: req.empresaNombre },
    config: await configDe(req.empresa, req.empresaNombre),
    plantilla: plantillaEmpresa(req.empresa),
    cambiados: Object.keys(guardada),
    puedeEditar: !!db() && esAdminEmpresa(req)
  }
}

rutas.get('/', manejar(async (req, res) => res.json(await respuesta(req))))

// Guarda la configuración completa que envía la pantalla. Lo que coincide con la plantilla
// no se guarda: «{}» devuelve la empresa a su plantilla.
rutas.put('/', manejar(async (req, res) => {
  if (!db()) return res.status(409).json({ error: 'config', detalle: 'La configuración necesita Supabase.' })
  if (!esAdminEmpresa(req)) return res.status(403).json({ error: 'config', detalle: 'Solo los administradores de la empresa cambian su configuración.' })
  let limpia
  try {
    limpia = limpiarConfig(req.empresa, req.body?.config)
  } catch (e) {
    return res.status(400).json({ error: 'config', detalle: e.message })
  }
  const { error } = await db().from('nagare_empresas').update({ config: limpia }).eq('id', req.empresa)
  if (error) throw new Error(error.message)
  invalidarEmpresas()
  res.json(await respuesta(req))
}))
