// Llamada a AWS Bedrock (API Converse) con validación de esquema y un reintento.
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import Ajv from 'ajv'
import { SCHEMAS } from './schemas.js'
import { MOCKS } from './mock.js'
import { logLlamada, logRespuestaBruta } from './logger.js'

const ajv = new Ajv({ allErrors: true, strict: false })
const validators = Object.fromEntries(Object.entries(SCHEMAS).map(([k, s]) => [k, ajv.compile(s)]))

// Límite de salida. Sonnet/Opus 5.5 son detallistas: con 4000 se cortaba el JSON.
const DEFAULT_MAX_TOKENS = Number(process.env.BEDROCK_MAX_TOKENS) || 16000

// Mismo método que TheJTool: usuario IAM (clave + secreto) y región eu-south-2
let client = null
function getClient() {
  if (!client) {
    client = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || 'eu-south-2',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
      }
    })
  }
  return client
}

// Mismos nombres cortos que TheJTool (api/_lib/bedrockClient.js)
const SONNET_CURRENT = 'eu.anthropic.claude-sonnet-5-5'
const MODEL_ID_MAP = {
  'claude-opus-5-5': 'eu.anthropic.claude-opus-5-5',
  'claude-opus-4-7': 'eu.anthropic.claude-opus-4-7',
  'claude-sonnet-5-5': SONNET_CURRENT,
  'claude-sonnet-4-6': 'eu.anthropic.claude-sonnet-4-6',
  'claude-haiku-5-5': 'eu.anthropic.claude-haiku-5-5',
  'claude-haiku-4-5-20251001': 'eu.anthropic.claude-haiku-4-5-20251001-v1:0'
}

// USD por millón de tokens (precios de lista; Bedrock puede facturar distinto)
const PRICING = {
  'eu.anthropic.claude-opus-5-5': { input: 4.00, output: 20.00 },
  'eu.anthropic.claude-opus-4-7': { input: 5.00, output: 25.00 },
  'eu.anthropic.claude-sonnet-5-5': { input: 2.00, output: 10.00 },
  'eu.anthropic.claude-sonnet-4-6': { input: 3.00, output: 15.00 },
  'eu.anthropic.claude-haiku-5-5': { input: 0.10, output: 0.50 },
  'eu.anthropic.claude-haiku-4-5-20251001-v1:0': { input: 1.00, output: 5.00 }
}

export const costeUsd = (modelo, tin, tout) => {
  const p = PRICING[modelo]
  return p ? Number(((tin * p.input + tout * p.output) / 1_000_000).toFixed(5)) : undefined
}

export const isMock = () => String(process.env.BEDROCK_MOCK).toLowerCase() === 'true'
const resolverModelo = () => {
  const m = process.env.BEDROCK_MODEL_ID || SONNET_CURRENT
  return MODEL_ID_MAP[m] || m
}
export const modelId = () => (isMock() ? 'mock' : resolverModelo())

export function credencialesOk() {
  return !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY)
}

// Quita ``` si los hubiera y extrae el objeto JSON
export function parseJson(text) {
  let t = (text || '').trim()
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  const start = t.indexOf('{')
  const end = t.lastIndexOf('}')
  if (start >= 0 && end > start) t = t.slice(start, end + 1)
  return JSON.parse(t)
}

function validar(paso, data) {
  const ok = validators[paso](data)
  if (ok) return null
  return ajv.errorsText(validators[paso].errors, { separator: '; ', dataVar: 'json' })
}

async function converse(system, messages, maxTokens, perfil) {
  const systemBlocks = [{ text: system }]
  if (String(process.env.BEDROCK_PROMPT_CACHE).toLowerCase() === 'true') {
    systemBlocks.push({ cachePoint: { type: 'default' } })
  }
  const out = await getClient().send(new ConverseCommand({
    // Perfil de inferencia de la empresa (ARN), si tiene; si no, el modelo de Nagare
    modelId: perfil || resolverModelo(),
    system: systemBlocks,
    messages,
    // Sin temperature: los modelos actuales (Sonnet/Opus 5.5) la rechazan. Igual que TheJTool.
    inferenceConfig: { maxTokens }
  }))
  // Los modelos con razonamiento pueden devolver un bloque reasoningContent antes del texto
  const text = (out.output?.message?.content || [])
    .filter(b => typeof b.text === 'string')
    .map(b => b.text)
    .join('')
  return { text, usage: out.usage || {}, stopReason: out.stopReason }
}

export class ValidacionError extends Error {
  constructor(detalle, uso) {
    super('validacion')
    this.detalle = detalle
    this.uso = uso
  }
}

/**
 * Ejecuta un paso: llama al modelo, valida y reintenta una vez si hace falta.
 * Devuelve { json, uso: { in, out, ms, modelo, coste_usd, perfil } }. Si falla la
 * validación, el ValidacionError lleva también el uso (los tokens se han gastado igual).
 * opciones.perfil: ARN del perfil de inferencia de la empresa.
 */
export async function ejecutarPaso(paso, system, userPrompt, { perfil } = {}) {
  const t0 = Date.now()

  if (isMock()) {
    await new Promise(r => setTimeout(r, 600))
    // Un mock puede ser una función del prompt (p. ej. la entrevista, que avanza con las respuestas)
    const base = MOCKS[paso]
    const json = structuredClone(typeof base === 'function' ? base(userPrompt) : base)
    const err = validar(paso, json)
    if (err) throw new Error(`El ejemplo simulado de "${paso}" no cumple el esquema: ${err}`)
    const uso = { in: 0, out: 0, ms: Date.now() - t0, modelo: 'mock', coste_usd: 0, perfil: false }
    logLlamada({ paso, ...uso, validacion: 'ok' })
    return { json, uso }
  }

  if (!credencialesOk()) {
    throw new Error('Faltan AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY. Ponlas en el .env o usa AWS_ENV_DESDE para leerlas del .env de TheJTool.')
  }

  const maxTokens = DEFAULT_MAX_TOKENS
  const messages = [{ role: 'user', content: [{ text: userPrompt }] }]
  let usoIn = 0
  let usoOut = 0
  // El coste se calcula con el modelo de base: el perfil de la empresa apunta a él
  const usoDe = () => ({ in: usoIn, out: usoOut, ms: Date.now() - t0, modelo: modelId(), coste_usd: costeUsd(modelId(), usoIn, usoOut) ?? 0, perfil: !!perfil })

  for (let intento = 1; intento <= 2; intento++) {
    const { text, usage, stopReason } = await converse(system, messages, maxTokens, perfil)
    usoIn += usage.inputTokens || 0
    usoOut += usage.outputTokens || 0

    // Respuesta cortada por el límite: reintentar no sirve (se cortaría igual)
    if (stopReason === 'max_tokens') {
      const uso = usoDe()
      logLlamada({ paso, intento, ...uso, validacion: 'cortada' })
      logRespuestaBruta(paso, text, `Cortada al llegar a ${maxTokens} tokens`)
      throw new ValidacionError(`La respuesta se cortó al llegar al límite de ${maxTokens} tokens. Sube BEDROCK_MAX_TOKENS en el .env o reduce el detalle de los datos.`, uso)
    }

    let json = null
    let error = null
    try {
      json = parseJson(text)
      error = validar(paso, json)
    } catch (e) {
      error = `JSON no válido: ${e.message}`
    }

    const uso = usoDe()
    logLlamada({ paso, intento, ...uso, validacion: error ? 'error' : 'ok', error: error || undefined })

    if (!error) return { json, uso }

    if (intento === 2) {
      logRespuestaBruta(paso, text, error)
      throw new ValidacionError(error, uso)
    }

    // Reintento: se le devuelve su respuesta y el error de validación
    messages.push({ role: 'assistant', content: [{ text: text || '{}' }] })
    messages.push({ role: 'user', content: [{ text: `La respuesta no cumple el esquema: ${error}\nDevuelve solo el JSON corregido.` }] })
  }
}
