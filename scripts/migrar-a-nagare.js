// Pasa Nagare del proyecto Supabase de TheJTool a su proyecto propio.
//
//   npm run nagare:migrar             aplica el esquema y copia los datos
//   npm run nagare:migrar -- --probar solo cuenta lo que copiaría, sin escribir nada
//
// Origen (proyecto de TheJTool): VITE_SUPABASE_URL + SUPABASE_SERVICE_KEY.
// Destino (proyecto de Nagare): NAGARE_SUPABASE_URL + NAGARE_SUPABASE_SERVICE_KEY
//   + NAGARE_DATABASE_URL (cadena del «Session pooler»).
//
// Se puede repetir: lo que ya está en el destino se deja como está.
// Qué copia:
//   1. Usuarios: solo los que tienen algo en Nagare (análisis, contexto, administración),
//      con el mismo id. Con THEJTOOL_DATABASE_URL (Session pooler del proyecto de TheJTool)
//      se copia también su contraseña cifrada; sin ella entran sin contraseña y la eligen
//      en /recuperar.
//   2. Perfiles (nombre, apellidos, aprobado).
//   3. Tablas: análisis, contexto (versiones y propuestas), administradores y demos.
//   4. Portadas (PNG del bucket document-uploads; el resto del bucket es de TheJTool),
//      y cambia sus URL dentro de los análisis.
// El proyecto de TheJTool no se toca: solo se lee.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'
import { createClient } from '@supabase/supabase-js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: path.join(ROOT, '.env') })

const PROBAR = process.argv.includes('--probar')
const BUCKET = 'document-uploads'
const TABLAS = [
  // [tabla, clave de conflicto]
  ['pc_expedientes', 'id'],
  ['nagare_contexto_versiones', 'id'],
  ['nagare_contexto_propuestas', 'id'],
  ['nagare_admins', 'user_id'],
  ['nagare_solicitudes_demo', 'id']
]

class Salida extends Error {}

function exigir(nombres) {
  const faltan = nombres.filter(n => !process.env[n])
  if (faltan.length) throw new Salida(`Faltan en .env: ${faltan.join(', ')}`)
}

const cliente = (url, clave) => createClient(url, clave, { auth: { autoRefreshToken: false, persistSession: false } })

async function leerTodo(sb, tabla) {
  const filas = []
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await sb.from(tabla).select('*').range(desde, desde + 999)
    if (error) throw new Salida(`No se pudo leer ${tabla} en el origen: ${error.message}`)
    filas.push(...data)
    if (data.length < 1000) return filas
  }
}

async function insertar(db, tabla, conflicto, filas) {
  let nuevas = 0
  for (const fila of filas) {
    const cols = Object.keys(fila)
    const valores = cols.map(c => (fila[c] !== null && typeof fila[c] === 'object' ? JSON.stringify(fila[c]) : fila[c]))
    const sql = `insert into public.${tabla} (${cols.map(c => `"${c}"`).join(', ')})
      values (${cols.map((_, i) => `$${i + 1}`).join(', ')})
      on conflict ("${conflicto}") do nothing`
    const r = await db.query(sql, valores)
    nuevas += r.rowCount
  }
  return nuevas
}

async function main() {
  exigir(['VITE_SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'NAGARE_SUPABASE_URL', 'NAGARE_SUPABASE_SERVICE_KEY', 'NAGARE_DATABASE_URL'])
  const urlOrigen = process.env.VITE_SUPABASE_URL.replace(/\/$/, '')
  const urlDestino = process.env.NAGARE_SUPABASE_URL.replace(/\/$/, '')
  if (urlOrigen === urlDestino) throw new Salida('El origen y el destino son el mismo proyecto.')

  const origen = cliente(urlOrigen, process.env.SUPABASE_SERVICE_KEY)
  const destino = cliente(urlDestino, process.env.NAGARE_SUPABASE_SERVICE_KEY)
  const db = new pg.Client({ connectionString: process.env.NAGARE_DATABASE_URL, ssl: { rejectUnauthorized: false } })
  await db.connect()

  try {
    console.log(PROBAR ? '— MODO PRUEBA: no se escribe nada —\n' : '')

    // 0) Esquema
    if (!PROBAR) {
      await db.query(fs.readFileSync(path.join(ROOT, 'supabase/nagare/001_esquema.sql'), 'utf8'))
      console.log('Esquema aplicado.')
    }

    // 1) Leer todo lo de Nagare en el origen
    const datos = {}
    for (const [t] of TABLAS) datos[t] = await leerTodo(origen, t)

    // Las URL públicas de las portadas apuntan al proyecto de origen: se cambian al destino
    const prefijoViejo = `${urlOrigen}/storage/v1/object/public/${BUCKET}/`
    const prefijoNuevo = `${urlDestino}/storage/v1/object/public/${BUCKET}/`
    let urlsCambiadas = 0
    datos.pc_expedientes = datos.pc_expedientes.map(e => {
      const out = { ...e }
      for (const k of ['datos', 'resultados']) {
        const s = JSON.stringify(e[k] ?? {})
        if (s.includes(prefijoViejo)) {
          urlsCambiadas += s.split(prefijoViejo).length - 1
          out[k] = JSON.parse(s.split(prefijoViejo).join(prefijoNuevo))
        }
      }
      return out
    })

    // 2) Usuarios que hay que llevar
    const ids = new Set()
    for (const e of datos.pc_expedientes) ids.add(e.user_id)
    for (const a of datos.nagare_admins) ids.add(a.user_id)
    for (const v of datos.nagare_contexto_versiones) v.creado_por && ids.add(v.creado_por)
    for (const p of datos.nagare_contexto_propuestas) {
      p.propuesto_por && ids.add(p.propuesto_por)
      p.resuelto_por && ids.add(p.resuelto_por)
    }

    const { data: perfiles, error: ePerf } = await origen.from('profiles').select('user_id, email, name, surname, approved').in('user_id', [...ids])
    if (ePerf) throw new Salida(`No se pudieron leer los perfiles: ${ePerf.message}`)

    let usuariosNuevos = 0
    for (const id of ids) {
      const { data: u, error } = await origen.auth.admin.getUserById(id)
      if (error || !u?.user) { console.warn(`  · usuario ${id} no existe en el origen: se omite`); continue }
      const perfil = perfiles.find(p => p.user_id === id) || {}
      const yaEsta = await destino.auth.admin.getUserById(id)
      if (!yaEsta.data?.user) {
        if (!PROBAR) {
          const { error: eCrear } = await destino.auth.admin.createUser({
            id,
            email: u.user.email,
            email_confirm: true,
            user_metadata: { name: perfil.name || '', surname: perfil.surname || '' }
          })
          if (eCrear) throw new Salida(`No se pudo crear ${u.user.email}: ${eCrear.message}`)
        }
        usuariosNuevos++
      }
      if (!PROBAR) {
        await db.query(
          `insert into public.profiles (user_id, email, name, surname, approved)
           values ($1, $2, $3, $4, $5)
           on conflict (user_id) do update set
             email = excluded.email, name = excluded.name, surname = excluded.surname,
             approved = excluded.approved, updated_at = now()`,
          [id, u.user.email, perfil.name || null, perfil.surname || null, !!perfil.approved]
        )
      }
      console.log(`  · ${u.user.email}${perfil.approved ? '' : ' (sin aprobar)'}`)
    }
    console.log(`Usuarios: ${ids.size} (${usuariosNuevos} nuevos en el destino).`)

    // 2b) Contraseñas (opcional, con THEJTOOL_DATABASE_URL): se copia el hash cifrado tal
    //     cual, así cada uno entra con su contraseña de siempre. Solo a quien nunca ha
    //     entrado en el destino (al crearlo, Supabase le pone una contraseña aleatoria);
    //     así no se pisa la que alguien haya elegido ya en Nagare. En el origen solo se lee.
    if (process.env.THEJTOOL_DATABASE_URL) {
      const dbOrigen = new pg.Client({ connectionString: process.env.THEJTOOL_DATABASE_URL, ssl: { rejectUnauthorized: false } })
      await dbOrigen.connect()
      try {
        const { rows } = await dbOrigen.query(
          "select id, encrypted_password from auth.users where id = any($1::uuid[]) and encrypted_password like '$2%'",
          [[...ids]]
        )
        let copiadas = 0
        for (const r of rows) {
          if (PROBAR) { copiadas++; continue }
          const u = await db.query(
            `update auth.users set encrypted_password = $2, updated_at = now()
             where id = $1 and last_sign_in_at is null
               and encrypted_password is distinct from $2`,
            [r.id, r.encrypted_password]
          )
          copiadas += u.rowCount
        }
        console.log(`Contraseñas: ${rows.length} en el origen, ${copiadas} ${PROBAR ? 'se copiarían' : 'copiadas ahora'}.`)
      } finally {
        await dbOrigen.end()
      }
    } else {
      console.log('Contraseñas: no se copian (falta THEJTOOL_DATABASE_URL).')
    }

    // 3) Tablas
    for (const [t, conflicto] of TABLAS) {
      const filas = datos[t]
      const nuevas = PROBAR ? 0 : await insertar(db, t, conflicto, filas)
      console.log(`${t}: ${filas.length} en el origen${PROBAR ? '' : `, ${nuevas} copiadas ahora`}.`)
    }
    console.log(`URL de portadas cambiadas dentro de los análisis: ${urlsCambiadas}.`)

    // 4) Portadas
    const so = origen.storage.from(BUCKET)
    const sd = destino.storage.from(BUCKET)
    const { data: raiz, error: eRaiz } = await so.list('', { limit: 1000 })
    if (eRaiz) throw new Salida(`No se pudo leer el bucket de origen: ${eRaiz.message}`)
    let archivos = 0, copiados = 0
    for (const carpeta of raiz.filter(x => !x.id)) {
      const { data: lista } = await so.list(carpeta.name, { limit: 1000 })
      const { data: yaHay } = PROBAR ? { data: [] } : await sd.list(carpeta.name, { limit: 1000 })
      for (const f of lista || []) {
        // Solo las portadas (PNG): el bucket también guarda documentos de TheJTool
        if (!f.id || !/\.png$/i.test(f.name)) continue
        archivos++
        if (PROBAR || (yaHay || []).some(x => x.name === f.name)) continue
        const p = `${carpeta.name}/${f.name}`
        const { data: blob, error: eDesc } = await so.download(p)
        if (eDesc) throw new Salida(`No se pudo descargar ${p}: ${eDesc.message}`)
        const { error: eSub } = await sd.upload(p, Buffer.from(await blob.arrayBuffer()), {
          contentType: f.metadata?.mimetype || 'image/png', upsert: false
        })
        if (eSub) throw new Salida(`No se pudo subir ${p}: ${eSub.message}`)
        copiados++
      }
    }
    console.log(`Portadas: ${archivos} en el origen${PROBAR ? '' : `, ${copiados} copiadas ahora`}.`)

    // 5) Comprobación
    if (!PROBAR) {
      console.log('\nEn el destino:')
      for (const [t] of TABLAS) {
        const { rows } = await db.query(`select count(*)::int n from public.${t}`)
        console.log(`  ${t}: ${rows[0].n}`)
      }
      const { rows } = await db.query('select count(*)::int n from public.profiles')
      console.log(`  profiles: ${rows[0].n}`)
    }
  } finally {
    await db.end()
  }
}

main().catch(e => {
  console.error(e instanceof Salida ? e.message : e)
  process.exitCode = 1
})
