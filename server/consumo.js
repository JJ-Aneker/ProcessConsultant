// Consumo de IA por empresa (006_consumo.sql).
// - llamarIA: comprueba el límite mensual de la empresa, llama a Bedrock (por el perfil de
//   inferencia de la empresa si tiene uno del modelo actual) y apunta la llamada.
// - resumenes para la ficha de empresa (pantalla Empresas, superadministradores).
// El coste es una estimación con los precios de lista; la factura real está en AWS, y con
// el perfil de inferencia sale separada por la etiqueta nagare-empresa.
import { supabaseConfigurado, getAdmin } from './supabase.js'
import { ejecutarPaso, ValidacionError, modelId, isMock } from './bedrock.js'
import { empresas } from './empresas.js'

let dbFn = () => (supabaseConfigurado() ? getAdmin() : null)
export const _usarDb = (fn) => { dbFn = fn }
const db = () => dbFn()

export class LimiteError extends Error {
  constructor(detalle) { super(detalle); this.detalle = detalle }
}

// Primer día del mes en curso (hora de Madrid), como fecha ISO
export function mesActual(fecha = new Date()) {
  const [y, m] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit' })
    .format(fecha).split('-')
  return `${y}-${m}-01`
}

// Instante en que empieza un mes en Madrid (con su horario de verano o de invierno)
export function inicioMes(mes) {
  const utc = new Date(`${mes}T00:00:00Z`)
  const off = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', timeZoneName: 'shortOffset' })
    .formatToParts(utc).find(p => p.type === 'timeZoneName')?.value || 'GMT+1'
  const [, signo, h, m] = /GMT([+-])(\d+)(?::(\d+))?/.exec(off) || [null, '+', '1', '0']
  const min = (Number(h) * 60 + Number(m || 0)) * (signo === '-' ? -1 : 1)
  return new Date(utc.getTime() - min * 60000)
}

export async function totalMes(empresa, mes = mesActual()) {
  const { data, error } = await db().from('nagare_consumo_mensual').select('*').eq('empresa', empresa).eq('mes', mes).maybeSingle()
  if (error) throw new Error(`No se pudo leer el consumo: ${error.message}`)
  return { llamadas: data?.llamadas || 0, fallidas: data?.fallidas || 0, tokens_in: Number(data?.tokens_in || 0), tokens_out: Number(data?.tokens_out || 0), coste_usd: Number(data?.coste_usd || 0) }
}

const datosEmpresa = async (id) => (await empresas()).find(e => e.id === id) || {}

// Apunta una llamada. Nunca rompe la respuesta al usuario si falla el registro.
async function registrar(req, { paso, expedienteId, uso = {}, resultado }) {
  if (!db()) return
  const fila = {
    empresa: req.empresa,
    user_id: req.userId || null,
    email: req.usuario || null,
    paso,
    expediente_id: expedienteId || null,
    modelo: uso.modelo || (isMock() ? 'mock' : modelId()),
    perfil: !!uso.perfil,
    tokens_in: uso.in || 0,
    tokens_out: uso.out || 0,
    ms: uso.ms || 0,
    coste_usd: uso.coste_usd || 0,
    resultado
  }
  const { error } = await db().from('nagare_consumo').insert(fila)
  if (error) console.error('[consumo] no se pudo apuntar la llamada:', error.message)
}

/**
 * Llamada a la IA en nombre de la empresa activa. Lanza LimiteError si la empresa ha
 * llegado a su límite del mes, y los errores de ejecutarPaso (ValidacionError…).
 */
export async function llamarIA(req, { paso, sistema, prompt, expedienteId }) {
  const emp = db() ? await datosEmpresa(req.empresa) : {}
  if (emp.limite_mensual_usd != null) {
    const { coste_usd } = await totalMes(req.empresa)
    if (coste_usd >= Number(emp.limite_mensual_usd)) {
      throw new LimiteError(`${emp.nombre || 'La empresa'} ha llegado a su límite de consumo de IA de este mes. Pide a Nagare que lo amplíe o espera al mes que viene.`)
    }
  }
  // El perfil solo sirve si se creó para el modelo que se usa ahora
  const perfil = emp.perfil_inferencia && emp.perfil_modelo === modelId() ? emp.perfil_inferencia : undefined
  const t0 = Date.now()
  try {
    const r = await ejecutarPaso(paso, sistema, prompt, { perfil })
    await registrar(req, { paso, expedienteId, uso: r.uso, resultado: 'ok' })
    return r
  } catch (e) {
    if (e instanceof ValidacionError) await registrar(req, { paso, expedienteId, uso: e.uso, resultado: 'validacion' })
    else await registrar(req, { paso, expedienteId, uso: { ms: Date.now() - t0, perfil: !!perfil }, resultado: 'error' })
    throw e
  }
}

// ---- Resúmenes (superadministradores) ----

// Consumo del mes en curso de todas las empresas: { [empresa]: { coste_usd, llamadas } }
export async function consumoDelMes() {
  const { data, error } = await db().from('nagare_consumo_mensual').select('empresa, coste_usd, llamadas').eq('mes', mesActual())
  if (error) throw new Error(`No se pudo leer el consumo: ${error.message}`)
  return Object.fromEntries(data.map(r => [r.empresa, { coste_usd: Number(r.coste_usd), llamadas: r.llamadas }]))
}

const sumar = (filas, clave) => {
  const m = new Map()
  for (const f of filas) {
    const k = clave(f)
    const a = m.get(k) || { clave: k, llamadas: 0, fallidas: 0, tokens_in: 0, tokens_out: 0, coste_usd: 0 }
    a.llamadas++
    if (f.resultado !== 'ok') a.fallidas++
    a.tokens_in += f.tokens_in
    a.tokens_out += f.tokens_out
    a.coste_usd += Number(f.coste_usd)
    m.set(k, a)
  }
  return [...m.values()].map(a => ({ ...a, coste_usd: Number(a.coste_usd.toFixed(5)) })).sort((a, b) => b.coste_usd - a.coste_usd || b.llamadas - a.llamadas)
}

// Ficha de una empresa: los últimos meses, y el detalle del mes elegido
export async function fichaConsumo(empresa, { mes = mesActual(), meses = 6 } = {}) {
  const desde = new Date(`${mes}T00:00:00Z`)
  desde.setUTCMonth(desde.getUTCMonth() - (meses - 1))
  const { data: porMes, error: e1 } = await db().from('nagare_consumo_mensual').select('*')
    .eq('empresa', empresa).gte('mes', desde.toISOString().slice(0, 10)).lte('mes', mes).order('mes')
  if (e1) throw new Error(e1.message)

  const ini = inicioMes(mes)
  const sig = new Date(`${mes}T00:00:00Z`); sig.setUTCMonth(sig.getUTCMonth() + 1)
  const fin = inicioMes(sig.toISOString().slice(0, 10))
  const { data: filas, error: e2 } = await db().from('nagare_consumo')
    .select('created_at, email, paso, modelo, perfil, tokens_in, tokens_out, ms, coste_usd, resultado')
    .eq('empresa', empresa).gte('created_at', ini.toISOString()).lt('created_at', fin.toISOString())
    .order('created_at', { ascending: false }).limit(20000)
  if (e2) throw new Error(e2.message)

  // Meses sin llamadas, a cero, para que la serie no tenga huecos
  const serie = []
  for (let i = 0; i < meses; i++) {
    const d = new Date(desde); d.setUTCMonth(d.getUTCMonth() + i)
    const m = d.toISOString().slice(0, 10)
    const r = porMes.find(x => x.mes === m)
    serie.push({ mes: m, llamadas: r?.llamadas || 0, coste_usd: Number(r?.coste_usd || 0), tokens_in: Number(r?.tokens_in || 0), tokens_out: Number(r?.tokens_out || 0) })
  }
  const total = sumar(filas, () => 'total')[0] || { llamadas: 0, fallidas: 0, tokens_in: 0, tokens_out: 0, coste_usd: 0 }
  return {
    mes,
    total,
    porMes: serie,
    porPersona: sumar(filas, f => f.email || '—'),
    porPaso: sumar(filas, f => f.paso),
    ultimas: filas.slice(0, 25).map(f => ({ ...f, coste_usd: Number(f.coste_usd) })),
    conPerfil: filas.filter(f => f.perfil).length
  }
}
