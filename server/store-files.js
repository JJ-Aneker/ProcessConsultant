// Almacenamiento en archivos: un JSON por expediente en data/expedientes. Solo para uso local.
import fs from 'node:fs/promises'
import path from 'node:path'

const DIR = path.resolve(process.cwd(), 'data', 'expedientes')
const ID_RE = /^[0-9a-f-]{36}$/i

async function ensureDir() {
  await fs.mkdir(DIR, { recursive: true })
}

const file = (id) => {
  if (!ID_RE.test(id)) throw new Error('Identificador no válido')
  return path.join(DIR, `${id}.json`)
}

export async function listar(owner, _tipo, { todos = false } = {}) {
  const autor = todos ? null : owner?.email
  await ensureDir()
  const files = (await fs.readdir(DIR)).filter(f => f.endsWith('.json'))
  const items = []
  for (const f of files) {
    try {
      const exp = JSON.parse(await fs.readFile(path.join(DIR, f), 'utf8'))
      if (autor && exp.autor !== autor) continue
      items.push(exp)
    } catch {
      // archivo dañado: se ignora
    }
  }
  return items.sort((a, b) => (b.actualizado || '').localeCompare(a.actualizado || ''))
}

export async function listarBiblioteca(owner) {
  const todos = await listar(null)
  return todos.filter(e => (e.tipo || 'completo') === 'completo' && (e.autor === owner?.email || e.datos?.publicacion?.publicado))
}

export async function leer(id) {
  try {
    return JSON.parse(await fs.readFile(file(id), 'utf8'))
  } catch (e) {
    if (e.code === 'ENOENT') return null
    throw e
  }
}

export async function guardar(exp) {
  await ensureDir()
  exp.actualizado = new Date().toISOString()
  // Escritura atómica: primero a un temporal y luego se renombra
  const destino = file(exp.id)
  const tmp = `${destino}.tmp`
  await fs.writeFile(tmp, JSON.stringify(exp, null, 2), 'utf8')
  await fs.rename(tmp, destino)
  return exp
}

export async function borrar(id) {
  try {
    await fs.unlink(file(id))
    return true
  } catch (e) {
    if (e.code === 'ENOENT') return false
    throw e
  }
}
