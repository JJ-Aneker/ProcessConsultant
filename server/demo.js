// POST /api/demo — formulario público «Solicitar una demo».
// 1) Valida (mismas reglas que el formulario) y filtra bots (campo trampa, tiempo mínimo
//    y límite por IP).
// 2) Guarda la solicitud: en Supabase (tabla nagare_solicitudes_demo) o, solo en local
//    sin Supabase, en data/solicitudes-demo.jsonl.
// 3) Envía la confirmación al solicitante y el aviso interno, desde MAIL_FROM.
// 4) Anota en la solicitud si los correos salieron.
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { normalizar, validar } from '../src/utils/solicitudDemo.js'
import { supabaseConfigurado, getAdmin } from './supabase.js'
import { enviar, correoConfirmacion, correoAviso, destinoAvisos } from './correo.js'
import { enVercel } from './env.js'

const TABLA = 'nagare_solicitudes_demo'
const TIEMPO_MINIMO_MS = 1500          // nadie rellena el formulario en menos
const VENTANA_MS = 10 * 60 * 1000
const MAX_POR_IP = 5                   // solicitudes por IP y ventana
const porIp = new Map()

const ipDe = (req) => (req.get('x-forwarded-for') || '').split(',')[0].trim() || req.socket?.remoteAddress || ''
const hash = (s) => crypto.createHash('sha256').update(`nagare:${s}`).digest('hex').slice(0, 32)

function demasiadas(ip) {
  const ahora = Date.now()
  const recientes = (porIp.get(ip) || []).filter(t => ahora - t < VENTANA_MS)
  recientes.push(ahora)
  porIp.set(ip, recientes)
  return recientes.length > MAX_POR_IP
}

async function guardar(fila) {
  if (supabaseConfigurado()) {
    const { data, error } = await getAdmin().from(TABLA).insert(fila).select('id, created_at').single()
    if (error) throw new Error(`Supabase: ${error.message}`)
    return { ...data, almacen: 'supabase' }
  }
  if (enVercel) throw new Error('Falta configurar Supabase en Vercel.')
  const id = crypto.randomUUID()
  const created_at = new Date().toISOString()
  const dir = path.resolve(process.cwd(), 'data')
  await fs.mkdir(dir, { recursive: true })
  await fs.appendFile(path.join(dir, 'solicitudes-demo.jsonl'), JSON.stringify({ id, created_at, ...fila }) + '\n', 'utf8')
  return { id, created_at, almacen: 'archivo' }
}

async function anotarCorreos(guardada, estado) {
  if (guardada.almacen !== 'supabase') return
  const { error } = await getAdmin().from(TABLA).update(estado).eq('id', guardada.id)
  if (error) console.error('No se pudo anotar el estado de los correos:', error.message)
}

// Misma persona en los últimos minutos: no se duplica ni se reenvía el correo.
async function duplicada(email) {
  if (!supabaseConfigurado()) return false
  const desde = new Date(Date.now() - VENTANA_MS).toISOString()
  const { data, error } = await getAdmin().from(TABLA).select('id').eq('email', email).gte('created_at', desde).limit(1)
  return !error && data?.length > 0
}

export async function solicitarDemo(req, res) {
  const body = req.body || {}

  // Campo trampa (invisible para personas) o envío instantáneo: se responde como si
  // hubiera ido bien para no dar pistas, pero no se guarda nada.
  const transcurrido = Number(body.transcurrido)
  if ((typeof body.web === 'string' && body.web.trim()) || (Number.isFinite(transcurrido) && transcurrido < TIEMPO_MINIMO_MS)) {
    return res.json({ ok: true, correo: true })
  }

  const ip = ipDe(req)
  if (demasiadas(ip)) {
    return res.status(429).json({ error: 'limite', detalle: 'Has enviado varias solicitudes seguidas. Espera unos minutos y vuelve a probar.' })
  }

  const s = normalizar(body)
  const errores = validar(s)
  if (Object.keys(errores).length) {
    return res.status(400).json({ error: 'validacion', detalle: 'Revisa los campos marcados.', campos: errores })
  }

  if (await duplicada(s.email)) return res.json({ ok: true, correo: true, repetida: true })

  const origen = String(body.origen || req.get('referer') || '').slice(0, 300) || null
  let guardada
  try {
    guardada = await guardar({
      nombre: s.nombre,
      empresa: s.empresa,
      email: s.email,
      telefono: s.telefono || null,
      mensaje: s.mensaje || null,
      acepta_privacidad: true,
      origen,
      ip_hash: ip ? hash(ip) : null,
      user_agent: (req.get('user-agent') || '').slice(0, 300) || null
    })
  } catch (e) {
    console.error('No se pudo guardar la solicitud de demo:', e.message)
    return res.status(500).json({ error: 'guardar', detalle: 'No hemos podido registrar tu solicitud.' })
  }

  const conf = correoConfirmacion(s)
  const aviso = correoAviso(s, { id: guardada.id, fecha: guardada.created_at, origen })
  const [rConf, rAviso] = await Promise.all([
    enviar({ to: s.email, ...conf, nombreRemitente: 'Nagare · Aneker' }),
    enviar({ to: destinoAvisos(), replyTo: { name: s.nombre, address: s.email }, ...aviso, nombreRemitente: 'Nagare · Web' })
  ])
  await anotarCorreos(guardada, {
    correo_confirmacion: rConf.ok,
    correo_aviso: rAviso.ok,
    error_correo: [rConf.error && `confirmación: ${rConf.error}`, rAviso.error && `aviso: ${rAviso.error}`].filter(Boolean).join(' · ').slice(0, 500) || null
  })

  // La solicitud ya está guardada: aunque falle el correo, para el usuario ha ido bien.
  res.json({ ok: true, correo: rConf.ok })
}
