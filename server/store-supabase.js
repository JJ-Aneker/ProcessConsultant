// Almacenamiento en Supabase (tabla public.pc_expedientes, ver supabase/migrations).
// El backend usa la clave de servicio y filtra siempre por el usuario.
import { getAdmin } from './supabase.js'

const TABLA = 'pc_expedientes'
const ID_RE = /^[0-9a-f-]{36}$/i

const desdeFila = (f) => f && ({
  id: f.id,
  tipo: f.tipo,
  user_id: f.user_id,
  autor: f.autor,
  estado: f.estado,
  datos: f.datos || {},
  resultados: f.resultados || {},
  creado: f.created_at,
  actualizado: f.updated_at
})

const aFila = (e) => ({
  id: e.id,
  tipo: e.tipo || 'completo',
  user_id: e.user_id,
  autor: e.autor,
  estado: e.estado,
  datos: e.datos || {},
  resultados: e.resultados || {},
  created_at: e.creado,
  updated_at: e.actualizado
})

const fallo = (error, que) => {
  if (error) throw new Error(`Supabase (${que}): ${error.message}`)
}

export async function listar(owner, tipo) {
  let q = getAdmin().from(TABLA).select('*').eq('user_id', owner.id).order('updated_at', { ascending: false })
  if (tipo) q = q.eq('tipo', tipo)
  const { data, error } = await q
  fallo(error, 'listar')
  return (data || []).map(desdeFila)
}

// Análisis completos del usuario y los que otros han publicado en la biblioteca
export async function listarBiblioteca(owner) {
  let q = getAdmin().from(TABLA).select('*').eq('tipo', 'completo').order('updated_at', { ascending: false })
  q = owner.id
    ? q.or(`user_id.eq.${owner.id},datos->publicacion->>publicado.eq.true`)
    : q.eq('datos->publicacion->>publicado', 'true')
  const { data, error } = await q
  fallo(error, 'biblioteca')
  return (data || []).map(desdeFila)
}

export async function leer(id) {
  if (!ID_RE.test(id)) throw new Error('Identificador no válido')
  const { data, error } = await getAdmin().from(TABLA).select('*').eq('id', id).maybeSingle()
  fallo(error, 'leer')
  return desdeFila(data)
}

export async function guardar(exp) {
  exp.actualizado = new Date().toISOString()
  const { error } = await getAdmin().from(TABLA).upsert(aFila(exp))
  fallo(error, 'guardar')
  return exp
}

export async function borrar(id) {
  if (!ID_RE.test(id)) throw new Error('Identificador no válido')
  const { error, count } = await getAdmin().from(TABLA).delete({ count: 'exact' }).eq('id', id)
  fallo(error, 'borrar')
  return count > 0
}
