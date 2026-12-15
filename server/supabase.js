// Cliente de Supabase con la clave de servicio (solo en el backend). Mismo proyecto que TheJTool.
import { createClient } from '@supabase/supabase-js'

const url = () => process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const serviceKey = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

export const supabaseConfigurado = () => !!(url() && serviceKey())

let admin = null
export function getAdmin() {
  if (!admin) {
    admin = createClient(url(), serviceKey(), { auth: { autoRefreshToken: false, persistSession: false } })
  }
  return admin
}
