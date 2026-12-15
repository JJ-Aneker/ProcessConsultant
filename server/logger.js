// Registro de llamadas a la IA: paso, modelo, tokens, duración y validación.
// No guarda el contenido de las llamadas, salvo la respuesta en bruto cuando falla
// la validación dos veces (para poder depurar).
import fs from 'node:fs'
import path from 'node:path'

const LOG_DIR = path.resolve(process.cwd(), 'logs')

function append(file, line) {
  // En Vercel el disco es de solo lectura: allí basta con los logs de la consola de Vercel
  if (process.env.VERCEL) return
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true })
    fs.appendFileSync(path.join(LOG_DIR, file), line + '\n', 'utf8')
  } catch (e) {
    console.error('No se pudo escribir el log:', e.message)
  }
}

export function logLlamada(datos) {
  const entry = { fecha: new Date().toISOString(), ...datos }
  console.log('[IA]', JSON.stringify(entry))
  append('llamadas.log', JSON.stringify(entry))
}

export function logRespuestaBruta(paso, texto, error) {
  if (process.env.VERCEL) console.error('[IA] respuesta no válida', JSON.stringify({ paso, error, inicio: (texto || '').slice(0, 300) }))
  append('respuestas-fallidas.log', JSON.stringify({ fecha: new Date().toISOString(), paso, error, texto }))
}
