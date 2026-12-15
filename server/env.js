// Carga de variables de entorno.
// 1) .env de este proyecto.
// 2) ENV_DESDE (o AWS_ENV_DESDE): otro .env, por ejemplo el de TheJTool, del que se toman
//    SOLO las claves de AWS y Supabase que no estén ya definidas aquí.
import 'dotenv/config'
import dotenv from 'dotenv'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(__dirname, '..')

export const CLAVES_COMPARTIDAS = [
  'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_REGION',
  'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_KEY', 'SUPABASE_SERVICE_ROLE_KEY'
]

const desde = process.env.ENV_DESDE || process.env.AWS_ENV_DESDE
if (desde) {
  const origen = path.resolve(ROOT, desde)
  try {
    const vars = dotenv.parse(fs.readFileSync(origen))
    const usadas = []
    for (const k of CLAVES_COMPARTIDAS) {
      if (!process.env[k] && vars[k]) { process.env[k] = vars[k]; usadas.push(k) }
    }
    console.log(`Variables leídas de ${origen}: ${usadas.join(', ') || 'ninguna (ya estaban definidas aquí)'}`)
  } catch (e) {
    console.error(`No se pudo leer ENV_DESDE (${origen}): ${e.message}`)
  }
}

export const enVercel = !!process.env.VERCEL
