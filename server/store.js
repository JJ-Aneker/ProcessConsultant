// Fachada de almacenamiento: Supabase si está configurado; si no, archivos locales.
import { randomUUID } from 'node:crypto'
import { supabaseConfigurado } from './supabase.js'
import * as files from './store-files.js'
import * as sb from './store-supabase.js'

const impl = () => (supabaseConfigurado() ? sb : files)
export const modoAlmacen = () => (supabaseConfigurado() ? 'supabase' : 'archivos')

// tipo: 'completo' (asistente de 6 pasos) o un módulo suelto:
// 'documentar' | 'diagnostico' | 'optimizar' | 'control'
// owner: { email, id } (id = usuario de Supabase, null en modo local)
export function nuevoExpediente(owner, tipo = 'completo') {
  const ahora = new Date().toISOString()
  return {
    id: randomUUID(),
    tipo,
    creado: ahora,
    actualizado: ahora,
    autor: owner.email,
    user_id: owner.id || null,
    estado: 'borrador',
    datos: tipo === 'completo'
      ? { general: {}, captura: {}, diagnostico: {}, optimizacion: {} }
      : { general: {}, modulo: {} },
    resultados: {}
  }
}

export const tipoDe = (exp) => exp.tipo || 'completo'

// ¿El expediente es de este usuario?
export const esPropio = (exp, owner) => (exp.user_id ? exp.user_id === owner.id : exp.autor === owner.email)

export const listar = async (owner, tipo) => {
  const items = await impl().listar(owner, tipo)
  return tipo ? items.filter(e => tipoDe(e) === tipo) : items
}
export const listarBiblioteca = (owner) => impl().listarBiblioteca(owner)
export const leer = (id) => impl().leer(id)
export const guardar = (exp) => impl().guardar(exp)
export const borrar = (id) => impl().borrar(id)
