// API del Analizador de Procesos Canon Iberia.
// La usan igual el servidor local (server/index.js) y Vercel (api/index.js).
// Las credenciales de AWS y Supabase solo viven aquí (variables de entorno).
import { ROOT, enVercel } from './env.js'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import * as store from './store.js'
import { requireUsuario, modoAuth } from './auth.js'
import { EJEMPLOS, ejemploHerramienta } from './ejemplos.js'
import { buildSystemPrompt, buildUserPrompt, buildUserPromptHerramienta, HERRAMIENTAS, PASOS_IA, REQUISITOS, ORDEN } from './prompts.js'
import { ejecutarPaso, ValidacionError, isMock, modelId, credencialesOk } from './bedrock.js'
import portadas from './portadas.js'

// Contexto de empresa: se lee una vez al arrancar
const NOMBRE_CONTEXTO = process.env.CONTEXTO_EMPRESA_PATH || 'documents/Contexto de empresa Canon Iberia.md'
const candidatos = [path.resolve(ROOT, NOMBRE_CONTEXTO), path.resolve(process.cwd(), NOMBRE_CONTEXTO)]
const CONTEXTO_PATH = candidatos.find(p => fs.existsSync(p))
let SYSTEM_PROMPT = null
if (CONTEXTO_PATH) {
  SYSTEM_PROMPT = buildSystemPrompt(fs.readFileSync(CONTEXTO_PATH, 'utf8'))
} else {
  console.error(`No se encuentra el contexto de empresa (${NOMBRE_CONTEXTO})`)
}

const app = express()
app.use(express.json({ limit: '2mb' }))

const owner = (req) => ({ email: req.usuario, id: req.userId })

async function cargarPropio(req, res) {
  let exp
  try {
    exp = await store.leer(req.params.id)
  } catch {
    res.status(400).json({ error: 'id', detalle: 'Identificador no válido' })
    return null
  }
  if (!exp) { res.status(404).json({ error: 'no_encontrado' }); return null }
  if (!store.esPropio(exp, owner(req))) { res.status(403).json({ error: 'prohibido' }); return null }
  return exp
}

const wrap = (fn) => (req, res) => fn(req, res).catch(e => {
  console.error(e)
  res.status(500).json({ error: 'interno', detalle: e.message })
})

// ---- Estado del servicio ----
app.get('/api/estado', (req, res) => {
  res.json({
    ok: true,
    mock: isMock(),
    modelo: modelId() || null,
    region: process.env.AWS_REGION || 'eu-south-2',
    credenciales: isMock() || credencialesOk(),
    auth: modoAuth(),
    almacen: store.modoAlmacen(),
    contexto: !!SYSTEM_PROMPT
  })
})

// ---- Expedientes ----
app.use('/api/expedientes', requireUsuario)
app.use('/api/analisis', requireUsuario)
app.use('/api/portadas', requireUsuario, (req, res, next) => portadas(req, res, err => {
  if (err) { console.error(err); return res.status(500).json({ error: 'interno', detalle: err.message }) }
  next()
}))

const TIPOS = ['completo', ...Object.keys(HERRAMIENTAS)]

app.get('/api/expedientes', wrap(async (req, res) => {
  const tipo = req.query.tipo
  const items = await store.listar(owner(req), tipo)
  res.json(items.map(e => ({
    id: e.id,
    tipo: store.tipoDe(e),
    nombre: e.datos?.general?.nombre_proceso || 'Sin nombre',
    area: e.datos?.general?.area_negocio || '',
    funcion: e.datos?.general?.funcion || '',
    estado: e.estado,
    creado: e.creado,
    actualizado: e.actualizado,
    pasos: Object.fromEntries(Object.entries(e.resultados || {}).map(([k, r]) => [k, { aprobado: !!r.aprobado, desactualizado: !!r.desactualizado }]))
  })))
}))

app.post('/api/expedientes', wrap(async (req, res) => {
  const tipo = req.body?.tipo || 'completo'
  if (!TIPOS.includes(tipo)) return res.status(400).json({ error: 'tipo', detalle: `Tipo no válido: ${tipo}` })
  const exp = store.nuevoExpediente(owner(req), tipo)
  await store.guardar(exp)
  res.status(201).json(exp)
}))

// Crea un análisis con los formularios ya rellenos (datos de ejemplo)
app.post('/api/expedientes/ejemplo/:clave', wrap(async (req, res) => {
  const ej = EJEMPLOS[req.params.clave]
  if (!ej) return res.status(404).json({ error: 'no_encontrado', detalle: 'Ejemplo no encontrado' })
  const tipo = req.body?.tipo || 'completo'
  if (!TIPOS.includes(tipo)) return res.status(400).json({ error: 'tipo', detalle: `Tipo no válido: ${tipo}` })
  const exp = store.nuevoExpediente(owner(req), tipo)
  exp.datos = tipo === 'completo' ? structuredClone(ej) : ejemploHerramienta(ej, tipo)
  await store.guardar(exp)
  res.status(201).json(exp)
}))

app.get('/api/expedientes/:id', wrap(async (req, res) => {
  const exp = await cargarPropio(req, res)
  if (exp) res.json(exp)
}))

// Guarda datos de formularios y ediciones/aprobaciones de resultados
app.put('/api/expedientes/:id', wrap(async (req, res) => {
  const exp = await cargarPropio(req, res)
  if (!exp) return
  const { datos, resultados, estado } = req.body || {}
  if (datos && typeof datos === 'object') exp.datos = datos
  if (resultados && typeof resultados === 'object') exp.resultados = resultados
  if (['borrador', 'en_curso', 'completado'].includes(estado)) exp.estado = estado
  await store.guardar(exp)
  res.json(exp)
}))

app.post('/api/expedientes/:id/duplicar', wrap(async (req, res) => {
  const orig = await cargarPropio(req, res)
  if (!orig) return
  const copia = store.nuevoExpediente(owner(req), store.tipoDe(orig))
  copia.datos = structuredClone(orig.datos)
  copia.datos.general = { ...copia.datos.general, nombre_proceso: `${orig.datos?.general?.nombre_proceso || 'Proceso'} (copia)` }
  copia.resultados = structuredClone(orig.resultados || {})
  copia.estado = orig.estado === 'completado' ? 'en_curso' : orig.estado
  await store.guardar(copia)
  res.status(201).json(copia)
}))

app.delete('/api/expedientes/:id', wrap(async (req, res) => {
  const exp = await cargarPropio(req, res)
  if (!exp) return
  await store.borrar(exp.id)
  res.status(204).end()
}))

// ---- Análisis con IA ----
app.post('/api/analisis/:id/paso/:paso', wrap(async (req, res) => {
  const { paso } = req.params
  if (!PASOS_IA.includes(paso)) return res.status(400).json({ error: 'paso', detalle: `Paso no válido: ${paso}` })

  const exp = await cargarPropio(req, res)
  if (!exp) return
  const tipo = store.tipoDe(exp)

  if (!SYSTEM_PROMPT) return res.status(500).json({ error: 'contexto', detalle: 'No se encuentra el documento de contexto de empresa en el servidor.' })

  let userPrompt
  if (tipo === 'completo') {
    // Los pasos previos tienen que estar aprobados y al día
    const pendientes = REQUISITOS[paso].filter(p => {
      const r = exp.resultados?.[p]
      return !r || !r.aprobado || r.desactualizado
    })
    if (pendientes.length) {
      return res.status(409).json({ error: 'requisitos', detalle: `Antes hay que aprobar: ${pendientes.join(', ')}` })
    }
    userPrompt = buildUserPrompt(paso, exp)
  } else {
    // Herramienta suelta: un único paso, sin requisitos previos
    if (HERRAMIENTAS[tipo] !== paso) return res.status(400).json({ error: 'paso', detalle: `Esta herramienta solo genera «${HERRAMIENTAS[tipo]}»` })
    userPrompt = buildUserPromptHerramienta(tipo, exp)
  }

  let resultado
  try {
    resultado = await ejecutarPaso(paso, SYSTEM_PROMPT, userPrompt)
  } catch (e) {
    if (e instanceof ValidacionError) return res.status(422).json({ error: 'validacion', detalle: e.detalle })
    console.error(e)
    return res.status(502).json({ error: 'ia', detalle: e.message })
  }

  // Volver a cargar por si el usuario guardó mientras la IA trabajaba
  const actual = (await store.leer(exp.id)) || exp
  actual.resultados = actual.resultados || {}
  actual.resultados[paso] = { json: resultado.json, aprobado: false, desactualizado: false, fecha: new Date().toISOString() }

  if (tipo === 'completo') {
    // Los pasos posteriores quedan desactualizados
    ORDEN.slice(ORDEN.indexOf(paso) + 1).forEach(p => {
      if (actual.resultados[p]) actual.resultados[p].desactualizado = true
    })
    if (actual.estado === 'borrador') actual.estado = 'en_curso'
  } else {
    actual.estado = 'completado'
  }
  await store.guardar(actual)

  res.json({ json: resultado.json, uso: resultado.uso, expediente: actual })
}))

export default app
