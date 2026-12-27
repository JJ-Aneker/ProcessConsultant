// Plan multiempresa: aplica supabase/nagare/002_empresas.sql, 003_solicitudes_acceso.sql,
// 004_config_empresa.sql y 006_consumo.sql, y nombra superadministradores.
//
//   npm run nagare:empresas -- --superadmin jj@canon.es
//   npm run nagare:empresas -- --mover-portadas     (al publicar el código multiempresa)
//   npm run nagare:empresas -- --quitar-admins-antiguos   (005: borra nagare_admins; ídem)
//
// Usa NAGARE_DATABASE_URL (Session pooler) y, para mover portadas, NAGARE_SUPABASE_URL y
// NAGARE_SUPABASE_SERVICE_KEY. Se puede repetir sin duplicar nada.
//
// --mover-portadas pasa las portadas de «<usuario>/archivo.png» a
// «canon-iberia/<usuario>/archivo.png» (una carpeta por empresa). Solo cuando el código
// publicado ya las busque por empresa: el anterior dejaría de verlas.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'
import { createClient } from '@supabase/supabase-js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: path.join(ROOT, '.env') })

const args = process.argv.slice(2)
const valor = (nombre) => { const i = args.indexOf(nombre); return i >= 0 ? args[i + 1] : null }
const SUPERADMIN = valor('--superadmin')
const MOVER = args.includes('--mover-portadas')
const QUITAR_ADMINS = args.includes('--quitar-admins-antiguos')
const EMPRESA_INICIAL = 'canon-iberia'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

class Salida extends Error {}

async function moverPortadas() {
  const url = process.env.NAGARE_SUPABASE_URL, clave = process.env.NAGARE_SUPABASE_SERVICE_KEY
  if (!url || !clave) throw new Salida('Faltan NAGARE_SUPABASE_URL o NAGARE_SUPABASE_SERVICE_KEY.')
  const st = createClient(url, clave, { auth: { persistSession: false } }).storage.from('document-uploads')
  const { data: raiz, error } = await st.list('', { limit: 1000 })
  if (error) throw new Salida(`No se pudo leer el bucket: ${error.message}`)
  let movidas = 0
  // Solo las carpetas de usuario (uuid) de la raíz: las de empresa ya están en su sitio
  for (const carpeta of raiz.filter(x => !x.id && UUID.test(x.name))) {
    const { data: archivos } = await st.list(carpeta.name, { limit: 1000 })
    for (const f of (archivos || []).filter(x => x.id)) {
      const de = `${carpeta.name}/${f.name}`
      const a = `${EMPRESA_INICIAL}/${de}`
      const { error: e } = await st.move(de, a)
      if (e) throw new Salida(`No se pudo mover ${de}: ${e.message}`)
      movidas++
    }
  }
  console.log(`Portadas movidas a ${EMPRESA_INICIAL}/: ${movidas}.`)
}

async function main() {
  if (!process.env.NAGARE_DATABASE_URL) throw new Salida('Falta NAGARE_DATABASE_URL en .env.')
  const db = new pg.Client({ connectionString: process.env.NAGARE_DATABASE_URL, ssl: { rejectUnauthorized: false } })
  await db.connect()
  try {
    const archivos = ['002_empresas.sql', '003_solicitudes_acceso.sql', '004_config_empresa.sql', '006_consumo.sql', ...(QUITAR_ADMINS ? ['005_quitar_nagare_admins.sql'] : [])]
    for (const f of archivos) {
      await db.query(fs.readFileSync(path.join(ROOT, 'supabase/nagare', f), 'utf8'))
    }
    console.log(`Esquema de empresas aplicado (${archivos.join(', ')}).`)

    if (SUPERADMIN) {
      const r = await db.query(
        `insert into public.nagare_superadmins (user_id)
         select id from auth.users where lower(email) = lower($1)
         on conflict (user_id) do nothing returning user_id`, [SUPERADMIN])
      const existe = await db.query('select 1 from auth.users where lower(email) = lower($1)', [SUPERADMIN])
      if (!existe.rowCount) throw new Salida(`No hay ningún usuario con el correo ${SUPERADMIN}.`)
      console.log(`Superadministrador ${SUPERADMIN}: ${r.rowCount ? 'añadido' : 'ya lo era'}.`)
    }

    const { rows: empresas } = await db.query(`
      select e.id, e.nombre, e.activa,
        count(m.*) filter (where m.rol = 'usuario')::int usuarios,
        count(m.*) filter (where m.rol = 'admin')::int admins,
        (select count(*)::int from public.pc_expedientes x where x.empresa = e.id) analisis
      from public.nagare_empresas e left join public.nagare_miembros m on m.empresa = e.id
      group by e.id order by e.nombre`)
    console.log('\nEmpresas:')
    for (const e of empresas) console.log(`  ${e.nombre} (${e.id})${e.activa ? '' : ' [inactiva]'}: ${e.usuarios} usuarios, ${e.admins} administradores, ${e.analisis} análisis`)
    const { rows: sa } = await db.query('select u.email from public.nagare_superadmins s join auth.users u on u.id = s.user_id order by 1')
    console.log(`Superadministradores: ${sa.map(x => x.email).join(', ') || 'ninguno'}`)
  } finally {
    await db.end()
  }
  if (MOVER) await moverPortadas()
}

main().catch(e => {
  console.error(e instanceof Salida ? e.message : e)
  process.exitCode = 1
})
