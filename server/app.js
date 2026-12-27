// API del Analizador de Procesos Canon Iberia.
// La usan igual el servidor local (server/index.js) y Vercel (api/index.js).
// Las credenciales de AWS y Supabase solo viven aquí (variables de entorno).
import './env.js'
import express from 'express'
import * as store from './store.js'
import { requireUsuario, modoAuth } from './auth.js'
import { EJEMPLOS, ejemploHerramienta, adaptarEjemplo } from './ejemplos.js'
import { buildSystemPrompt, buildUserPrompt, buildUserPromptHerramienta, promptExtraccion, promptEntrevista, HERRAMIENTAS, PASOS_IA, REQUISITOS, ORDEN } from './prompts.js'
import { ValidacionError, isMock, modelId, credencialesOk } from './bedrock.js'
import { llamarIA, LimiteError } from './consumo.js'
import portadas from './portadas.js'
import { resumen as resumenBiblioteca, publicado } from './biblioteca.js'
import { extraerTexto, DocumentoError, MAX_BYTES } from './documentos.js'
import { aFormulario, deFormulario } from './captura-form.js'
import { detectarDatosSensibles, anonimizar } from '../src/utils/datosSensibles.js'
import { solicitarDemo } from './demo.js'
import { obtenerContexto, rutas as rutasContexto } from './contexto.js'
import { rutas as rutasMiembros } from './miembros.js'
import { rutas as rutasConfig } from './config-empresa.js'
import { rutas as rutasPlataforma } from './plataforma.js'
import { requireEmpresa, quienSoy, esAdminEmpresa, EMPRESA_POR_DEFECTO } from './empresas.js'

// Instrucciones de sistema con el contexto vigente de la empresa activa (Supabase o, para
// la empresa por defecto, el archivo). Se piden en cada llamada: los cambios del contexto
// se aplican al siguiente análisis (como mucho, 60 s de caché). Una empresa que aún no
// tiene contexto analiza solo con su nombre.
async function systemPrompt(req) {
  const ctx = await obtenerContexto(req.empresa)
  if (ctx?.secciones?.length) return buildSystemPrompt(ctx.markdown, req.config)
  if (req.empresa === EMPRESA_POR_DEFECTO) return null
  return buildSystemPrompt(`# ${req.empresaNombre}\n\nEsta empresa aún no ha descrito su contexto. Analiza el proceso solo con los datos que da el usuario.`, req.config)
}
const SIN_CONTEXTO = { error: 'contexto', detalle: 'No se encuentra el contexto de empresa en el servidor.' }

const app = express()
app.use(express.json({ limit: '2mb' }))

const owner = (req) => ({ email: req.usuario, id: req.userId, empresa: req.empresa })

// Permisos sobre un expediente (siempre dentro de la empresa activa):
// - 'editar': su autor, los administradores de la empresa y, si es un análisis completo
//   publicado en la biblioteca, cualquier miembro.
// - 'autor': solo su autor (publicar y retirar de la biblioteca).
// - 'borrar': su autor y los administradores de la empresa.
async function cargar(req, res, permiso = 'editar') {
  let exp
  try {
    exp = await store.leer(req.params.id)
  } catch {
    res.status(400).json({ error: 'id', detalle: 'Identificador no válido' })
    return null
  }
  // Un análisis de otra empresa no existe para esta (404, sin decir de quién es)
  if (!exp || !store.deLaEmpresa(exp, owner(req), EMPRESA_POR_DEFECTO)) { res.status(404).json({ error: 'no_encontrado' }); return null }
  const propio = store.esPropio(exp, owner(req))
  const compartido = store.tipoDe(exp) === 'completo' && publicado(exp)
  const permitido = permiso === 'autor' ? false
    : permiso === 'borrar' ? esAdminEmpresa(req)
      : compartido || esAdminEmpresa(req)
  if (!propio && !permitido) {
    const detalle = permiso === 'autor' ? 'Solo el autor del análisis puede hacer esto.'
      : permiso === 'borrar' ? 'Solo su autor o un administrador de la empresa puede borrar este análisis.'
        : 'Este análisis no es tuyo ni está publicado en la biblioteca.'
    res.status(403).json({ error: 'prohibido', detalle })
    return null
  }
  return exp
}

// propio: es del usuario. comoAdmin: lo ve solo por ser administrador (no está publicado)
const conPropio = (exp, req) => {
  const propio = store.esPropio(exp, owner(req))
  const compartido = store.tipoDe(exp) === 'completo' && publicado(exp)
  return { ...exp, propio, comoAdmin: !propio && !compartido && esAdminEmpresa(req) }
}

// Quién tocó el análisis por última vez (útil en los compartidos)
const marcarEdicion = (exp, req) => {
  exp.datos = { ...exp.datos, ultima_edicion: { por: req.usuario, fecha: new Date().toISOString() } }
}

const mismaVersion = (a, b) => new Date(a).getTime() === new Date(b).getTime()

const wrap = (fn) => (req, res) => fn(req, res).catch(e => {
  console.error(e)
  res.status(500).json({ error: 'interno', detalle: e.message })
})

// ---- Estado del servicio ----
app.get('/api/estado', wrap(async (req, res) => {
  const ctx = await obtenerContexto()
  res.json({
    ok: true,
    mock: isMock(),
    modelo: modelId() || null,
    region: process.env.AWS_REGION || 'eu-south-2',
    credenciales: isMock() || credencialesOk(),
    auth: modoAuth(),
    almacen: store.modoAlmacen(),
    contexto: !!ctx,
    contextoOrigen: ctx?.origen || null,
    contextoVersion: ctx?.version ?? null
  })
}))

// ---- Solicitud de demo (pública, sin sesión) ----
app.post('/api/demo', wrap(solicitarDemo))

// ---- Quién soy: mis empresas y la activa (no exige tener empresa) ----
app.get('/api/yo', requireUsuario, wrap(async (req, res) => res.json(await quienSoy(req))))

// ---- Contexto de la compañía (ver, proponer y, los administradores, editar) ----
// Todo lo que sigue trabaja dentro de la empresa activa (cabecera X-Empresa)
app.use('/api/contexto', requireUsuario, requireEmpresa, rutasContexto)
app.use('/api/miembros', requireUsuario, requireEmpresa, rutasMiembros)
app.use('/api/empresa/config', requireUsuario, requireEmpresa, rutasConfig)

// ---- Plataforma: empresas y solicitudes de acceso (solo superadministradores) ----
app.use('/api/plataforma', requireUsuario, rutasPlataforma)

// ---- Expedientes ----
app.use('/api/expedientes', requireUsuario, requireEmpresa)
app.use('/api/analisis', requireUsuario, requireEmpresa)
app.use('/api/portadas', requireUsuario, requireEmpresa, (req, res, next) => portadas(req, res, err => {
  if (err) { console.error(err); return res.status(500).json({ error: 'interno', detalle: err.message }) }
  next()
}))

const TIPOS = ['completo', ...Object.keys(HERRAMIENTAS)]

// ?alcance=empresa: los de todas las personas de la empresa (solo administradores)
app.get('/api/expedientes', wrap(async (req, res) => {
  const tipo = req.query.tipo
  const todos = req.query.alcance === 'empresa'
  if (todos && !esAdminEmpresa(req)) return res.status(403).json({ error: 'prohibido', detalle: 'Solo los administradores ven los análisis de toda la empresa.' })
  const items = await store.listar(owner(req), tipo, { todos })
  res.json(items.map(e => ({
    id: e.id,
    tipo: store.tipoDe(e),
    autor: e.autor || '',
    propio: store.esPropio(e, owner(req)),
    nombre: e.datos?.general?.nombre_proceso || 'Sin nombre',
    area: e.datos?.general?.area_negocio || '',
    funcion: e.datos?.general?.funcion || '',
    estado: e.estado,
    publicado: publicado(e),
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
  exp.datos = adaptarEjemplo(tipo === 'completo' ? structuredClone(ej) : ejemploHerramienta(ej, tipo), req.config)
  await store.guardar(exp)
  res.status(201).json(exp)
}))

app.get('/api/expedientes/:id', wrap(async (req, res) => {
  const exp = await cargar(req, res)
  if (exp) res.json(conPropio(exp, req))
}))

// Guarda datos de formularios y ediciones/aprobaciones de resultados.
// `base` es la versión (fecha de actualización) sobre la que editaba el navegador: si otra
// persona ha guardado después, se rechaza con 409 para no pisar sus cambios.
app.put('/api/expedientes/:id', wrap(async (req, res) => {
  const exp = await cargar(req, res)
  if (!exp) return
  const { datos, resultados, estado, base } = req.body || {}
  if (base && !mismaVersion(base, exp.actualizado)) {
    const quien = exp.datos?.ultima_edicion?.por
    return res.status(409).json({
      error: 'conflicto',
      detalle: `${quien && quien !== req.usuario ? quien : 'Otra sesión'} ha guardado cambios en este análisis mientras lo editabas.`,
      expediente: conPropio(exp, req)
    })
  }
  // La publicación en la biblioteca solo cambia con /publicar
  if (datos && typeof datos === 'object') exp.datos = { ...datos, publicacion: exp.datos?.publicacion }
  if (resultados && typeof resultados === 'object') exp.resultados = resultados
  if (['borrador', 'en_curso', 'completado'].includes(estado)) exp.estado = estado
  marcarEdicion(exp, req)
  await store.guardar(exp)
  res.json(conPropio(exp, req))
}))

function copiaDe(orig, req) {
  const copia = store.nuevoExpediente(owner(req), store.tipoDe(orig))
  copia.datos = structuredClone(orig.datos)
  delete copia.datos.publicacion
  delete copia.datos.ultima_edicion
  copia.datos.general = { ...copia.datos.general, nombre_proceso: `${orig.datos?.general?.nombre_proceso || 'Proceso'} (copia)` }
  copia.resultados = structuredClone(orig.resultados || {})
  copia.estado = orig.estado === 'completado' ? 'en_curso' : orig.estado
  return copia
}

app.post('/api/expedientes/:id/duplicar', wrap(async (req, res) => {
  const orig = await cargar(req, res)
  if (!orig) return
  const copia = copiaDe(orig, req)
  await store.guardar(copia)
  res.status(201).json(copia)
}))

// Publicar o retirar un análisis completo de la biblioteca de procesos.
// Publicado, cualquier usuario puede verlo y editarlo; solo el autor puede publicarlo o retirarlo.
app.post('/api/expedientes/:id/publicar', wrap(async (req, res) => {
  const exp = await cargar(req, res, 'autor')
  if (!exp) return
  if (store.tipoDe(exp) !== 'completo') return res.status(400).json({ error: 'tipo', detalle: 'Solo se publican análisis completos' })
  const si = !!req.body?.publicado
  exp.datos = { ...exp.datos, publicacion: si ? { publicado: true, fecha: new Date().toISOString(), por: req.usuario } : { publicado: false } }
  await store.guardar(exp)
  res.json({ publicacion: exp.datos.publicacion, actualizado: exp.actualizado })
}))

// ---- Biblioteca de procesos ----
// Tus análisis completos más los que otros de tu empresa han publicado. Todos se abren en el editor.
app.use('/api/biblioteca', requireUsuario, requireEmpresa)

app.get('/api/biblioteca', wrap(async (req, res) => {
  const items = await store.listarBiblioteca(owner(req))
  res.json(items.map(e => resumenBiblioteca(e, store.esPropio(e, owner(req)))))
}))

app.delete('/api/expedientes/:id', wrap(async (req, res) => {
  const exp = await cargar(req, res, 'borrar')
  if (!exp) return
  await store.borrar(exp.id)
  res.status(204).end()
}))

// ---- Análisis con IA ----
app.post('/api/analisis/:id/paso/:paso', wrap(async (req, res) => {
  const { paso } = req.params
  if (!PASOS_IA.includes(paso)) return res.status(400).json({ error: 'paso', detalle: `Paso no válido: ${paso}` })

  const exp = await cargar(req, res)
  if (!exp) return
  const tipo = store.tipoDe(exp)

  const sistema = await systemPrompt(req)
  if (!sistema) return res.status(500).json(SIN_CONTEXTO)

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
    userPrompt = buildUserPrompt(paso, exp, req.config)
  } else {
    // Herramienta suelta: un único paso, sin requisitos previos
    if (HERRAMIENTAS[tipo] !== paso) return res.status(400).json({ error: 'paso', detalle: `Esta herramienta solo genera «${HERRAMIENTAS[tipo]}»` })
    userPrompt = buildUserPromptHerramienta(tipo, exp, req.config)
  }

  let resultado
  try {
    resultado = await llamarIA(req, { paso, sistema, prompt: userPrompt, expedienteId: exp.id })
  } catch (e) {
    if (e instanceof LimiteError) return res.status(429).json({ error: 'limite', detalle: e.detalle })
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
  marcarEdicion(actual, req)
  await store.guardar(actual)

  res.json({ json: resultado.json, uso: resultado.uso, expediente: conPropio(actual, req) })
}))

// ---- Asistente de entrada (fase 2, etapa 1) ----
// Rellena el formulario de captura desde un documento o con una entrevista guiada.
// Los documentos se leen en memoria y no se guardan. El formulario solo cambia cuando el
// usuario aplica la propuesta en el navegador (y se guarda como cualquier otra edición).
app.use('/api/asistente', requireUsuario, requireEmpresa)

// 1) Extraer el texto (sin IA): el usuario lo revisa y ve los avisos de datos personales
app.post('/api/asistente/extraer',
  express.raw({ type: 'application/octet-stream', limit: MAX_BYTES }),
  wrap(async (req, res) => {
    let nombre = 'documento'
    try { nombre = decodeURIComponent(req.get('X-Nombre-Archivo') || 'documento') } catch { /* nombre por defecto */ }
    try {
      const r = await extraerTexto(Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0), nombre)
      res.json({ nombre, ...r, avisos: detectarDatosSensibles(r.texto) })
    } catch (e) {
      if (e instanceof DocumentoError) return res.status(422).json({ error: 'documento', detalle: e.message })
      throw e
    }
  }))

// Errores de la IA comunes a las dos llamadas del asistente
async function llamarAsistente(req, res, tipo, prompt) {
  const sistema = await systemPrompt(req)
  if (!sistema) {
    res.status(500).json(SIN_CONTEXTO)
    return null
  }
  try {
    return await llamarIA(req, { paso: tipo, sistema, prompt, expedienteId: req.params.id })
  } catch (e) {
    if (e instanceof LimiteError) { res.status(429).json({ error: 'limite', detalle: e.detalle }); return null }
    if (e instanceof ValidacionError) { res.status(422).json({ error: 'validacion', detalle: e.detalle }); return null }
    console.error(e)
    res.status(502).json({ error: 'ia', detalle: e.message })
    return null
  }
}

// 2) Rellenar el formulario a partir del texto revisado por el usuario
app.post('/api/asistente/:id/rellenar', wrap(async (req, res) => {
  const exp = await cargar(req, res)
  if (!exp) return
  const { texto, nombre, ocultarDatos = true } = req.body || {}
  if (typeof texto !== 'string' || texto.trim().length < 40) return res.status(400).json({ error: 'texto', detalle: 'No hay texto suficiente para rellenar el formulario.' })
  const limpio = (ocultarDatos ? anonimizar(texto) : texto).slice(0, 60000)
  const r = await llamarAsistente(req, res, 'extraccion', promptExtraccion(exp, { texto: limpio, nombre }, req.config))
  if (!r) return
  res.json({
    propuesta: aFormulario(r.json.campos, req.config),
    preguntas: r.json.datos_faltantes || [],
    supuestos: r.json.supuestos || [],
    confianza: r.json.confianza,
    uso: r.uso
  })
}))

// 3) Entrevista guiada: una pregunta cada vez; devuelve el formulario actualizado
app.post('/api/asistente/:id/entrevista', wrap(async (req, res) => {
  const exp = await cargar(req, res)
  if (!exp) return
  const { datos = {}, historial = [] } = req.body || {}
  if (!Array.isArray(historial) || historial.length > 20) return res.status(400).json({ error: 'historial', detalle: 'La entrevista no es válida o es demasiado larga.' })
  // Las respuestas se envían a la IA sin datos personales
  const hist = historial.map(h => ({ pregunta: String(h?.pregunta || '').slice(0, 500), respuesta: anonimizar(String(h?.respuesta || '')).slice(0, 4000) }))
  const r = await llamarAsistente(req, res, 'entrevista', promptEntrevista(exp, { campos: deFormulario(datos), historial: hist }, req.config))
  if (!r) return
  const terminado = !!r.json.terminado || !r.json.siguiente_pregunta?.trim() || hist.length >= 12
  res.json({
    propuesta: aFormulario(r.json.campos, req.config),
    pregunta: terminado ? '' : r.json.siguiente_pregunta.trim(),
    porQue: terminado ? '' : (r.json.por_que || ''),
    terminado,
    uso: r.uso
  })
}))

export default app
