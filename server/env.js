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

// SUPABASE_PROYECTO=nagare (solo en local): usa el proyecto Supabase propio de Nagare
// (variables NAGARE_*) en lugar del de TheJTool. En Vercel no hace falta: allí las
// variables VITE_SUPABASE_* y SUPABASE_SERVICE_KEY ya apuntan al proyecto que toque.
export const NAGARE_PROPIO = {
  VITE_SUPABASE_URL: 'NAGARE_SUPABASE_URL',
  VITE_SUPABASE_ANON_KEY: 'NAGARE_SUPABASE_ANON_KEY',
  SUPABASE_SERVICE_KEY: 'NAGARE_SUPABASE_SERVICE_KEY'
}
if (process.env.SUPABASE_PROYECTO === 'nagare') {
  for (const [k, origen] of Object.entries(NAGARE_PROPIO)) {
    if (process.env[origen]) process.env[k] = process.env[origen]
  }
  delete process.env.SUPABASE_URL
  delete process.env.SUPABASE_SERVICE_ROLE_KEY
  console.log('Supabase: proyecto propio de Nagare')
}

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
