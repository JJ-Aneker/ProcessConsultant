// Importa el contexto de compañía de un archivo .md a Supabase (versión 1).
//   npm run contexto:importar             → crea la versión 1 si aún no hay ninguna
//   npm run contexto:importar -- --forzar → crea una versión nueva aunque ya haya versiones
//   npm run contexto:importar -- --probar → solo trocea y comprueba, sin escribir nada
//   npm run contexto:importar -- --empresa acme --archivo "documents/Contexto Acme.md"
//                                          → otra empresa (por defecto, canon-iberia y su archivo)
// Los administradores también pueden importar un .md desde «Contexto de la compañía».
import { ROOT } from '../server/env.js'
import fs from 'node:fs'
import path from 'node:path'
import { supabaseConfigurado, getAdmin } from '../server/supabase.js'
import { parsearMarkdown, componerMarkdown, validarSecciones, medir } from '../src/utils/contextoMd.js'

const argv = process.argv.slice(2)
const valor = (nombre) => { const i = argv.indexOf(nombre); return i >= 0 ? argv[i + 1] : null }
const EMPRESA = valor('--empresa') || process.env.CONTEXTO_EMPRESA || 'canon-iberia'
const ARCHIVO = path.resolve(ROOT, valor('--archivo') || process.env.CONTEXTO_EMPRESA_PATH || 'documents/Contexto de empresa Canon Iberia.md')
if (valor('--empresa') && !valor('--archivo') && EMPRESA !== 'canon-iberia') {
  console.error('✖ Con --empresa indica también --archivo (el archivo por defecto es el de Canon Iberia).')
  process.exit(1)
}
const args = new Set(argv)
const forzar = args.has('--forzar')
const probar = args.has('--probar')

class Salida extends Error {}
const salir = (msg) => { throw new Salida(msg) }

// Palabras de un Markdown, sin la sintaxis, para comprobar que no se pierde ningún término
const palabras = (md) => new Set(
  md.replace(/<!--[\s\S]*?-->/g, '').replace(/^#\s.*$/m, '').replace(/^##\s+/gm, '')
    .toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}.'’@/-]*/gu) || []
)

async function main() {
const md = fs.readFileSync(ARCHIVO, 'utf8')
const secciones = parsearMarkdown(md)
const { errores } = validarSecciones(secciones)
if (errores.length) salir(`El archivo no da un contexto válido:\n  - ${errores.join('\n  - ')}`)

// Comprobación: al volver a componer y trocear no se pierde ninguna fila ni ningún término
const compuesto = componerMarkdown(secciones)
const otra = parsearMarkdown(compuesto)
console.log(`Archivo: ${path.relative(ROOT, ARCHIVO)}`)
console.log(`Secciones: ${secciones.length}\n`)
let ok = otra.length === secciones.length
secciones.forEach((s, i) => {
  const o = otra[i]
  if (s.tipo === 'tabla') {
    const igual = o?.tipo === 'tabla' && o.filas.length === s.filas.length && o.columnas.length === s.columnas.length
    if (!igual) ok = false
    console.log(`  ${igual ? '✓' : '✖'} ${s.titulo} · tabla de ${s.columnas.length} columnas · ${s.filas.length} filas (recompuesta: ${o?.filas?.length ?? 0})`)
  } else {
    console.log(`  ✓ ${s.titulo} · texto · ${s.contenido.length} caracteres`)
  }
})
const faltan = [...palabras(md)].filter(p => !palabras(compuesto).has(p))
if (faltan.length) { ok = false; console.log(`\n  ✖ Términos que se pierden: ${faltan.slice(0, 30).join(', ')}`) }
else console.log('\n  ✓ No se pierde ningún término')
const filas = secciones.reduce((n, s) => n + (s.filas?.length || 0), 0)
const { caracteres, tokens } = medir(secciones)
console.log(`  Total: ${secciones.filter(s => s.tipo === 'tabla').length} tablas, ${filas} filas, ${caracteres} caracteres (unos ${tokens} tokens)`)
if (!ok) salir('La comprobación ha fallado: no se importa nada.')

if (probar) { console.log('\nModo prueba: no se ha escrito nada.'); return }
if (!supabaseConfigurado()) salir('Falta configurar Supabase (VITE_SUPABASE_URL y SUPABASE_SERVICE_KEY) en .env.')

const db = getAdmin()
const { data: emp } = await db.from('nagare_empresas').select('id').eq('id', EMPRESA).maybeSingle()
if (!emp) salir(`No existe la empresa «${EMPRESA}». Créala antes en la pantalla Empresas.`)
const { data: ultima, error: e1 } = await db.from('nagare_contexto_versiones')
  .select('version').eq('empresa', EMPRESA).order('version', { ascending: false }).limit(1).maybeSingle()
if (e1) salir(`No se pudo leer el historial: ${e1.message}. ¿Has ejecutado la migración 20261223_nagare_contexto.sql?`)
if (ultima && !forzar) {
  console.log(`\nYa hay ${ultima.version} versión(es) en Supabase. No se hace nada (usa --forzar para crear otra).`)
  return
}
const version = (ultima?.version || 0) + 1
const { error: e2 } = await db.from('nagare_contexto_versiones').insert({
  empresa: EMPRESA, version, secciones, comentario: 'Importado desde el archivo', creado_por_email: 'importación'
})
if (e2) salir(`No se pudo guardar: ${e2.message}`)
console.log(`\n✓ Guardada la versión ${version} de «${EMPRESA}».`)
}

main().catch(e => {
  console.error(e instanceof Salida ? `\n✖ ${e.message}` : e)
  process.exitCode = 1
})
