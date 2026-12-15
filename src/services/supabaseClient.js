// Cliente de Supabase del navegador (clave pública). Mismo proyecto que TheJTool.
// Si no hay configuración, la app funciona en modo local (solo email, sin login).
import { createClient } from '@supabase/supabase-js'

const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseActivo = !!(URL && KEY)
export const supabase = supabaseActivo ? createClient(URL, KEY) : null
