// Identificación del usuario.
// - Con Supabase: token de sesión (Authorization: Bearer ...) y perfil aprobado en «profiles»,
//   igual que TheJTool.
// - Sin Supabase (solo en local): email en la cabecera X-Usuario.
import { supabaseConfigurado, getAdmin } from './supabase.js'
import { enVercel } from './env.js'

export const modoAuth = () => (supabaseConfigurado() ? 'supabase' : 'local')

// Caché corta de aprobaciones para no consultar «profiles» en cada llamada
const aprobados = new Map()
const TTL = 5 * 60 * 1000

async function estaAprobado(userId) {
  const c = aprobados.get(userId)
  if (c && Date.now() - c.t < TTL) return c.ok
  const { data, error } = await getAdmin().from('profiles').select('approved').eq('user_id', userId).maybeSingle()
  if (error) throw new Error(`No se pudo comprobar el perfil: ${error.message}`)
  const ok = !!data?.approved
  aprobados.set(userId, { ok, t: Date.now() })
  return ok
}

export async function requireUsuario(req, res, next) {
  try {
    if (modoAuth() === 'supabase') {
      const token = (req.get('Authorization') || '').replace(/^Bearer\s+/i, '')
      if (!token) return res.status(401).json({ error: 'sesion', detalle: 'Inicia sesión para continuar.' })
      const { data, error } = await getAdmin().auth.getUser(token)
      if (error || !data?.user) return res.status(401).json({ error: 'sesion', detalle: 'La sesión ha caducado. Vuelve a iniciar sesión.' })
      if (!(await estaAprobado(data.user.id))) {
        return res.status(403).json({ error: 'no_aprobado', detalle: 'Tu usuario aún no está aprobado. Pide acceso al administrador.' })
      }
      req.usuario = data.user.email
      req.userId = data.user.id
      return next()
    }

    // En Vercel no se permite el modo local: la app quedaría abierta a cualquiera
    if (enVercel) {
      return res.status(503).json({ error: 'config', detalle: 'Falta configurar Supabase (VITE_SUPABASE_URL y SUPABASE_SERVICE_KEY) en Vercel.' })
    }
    const raw = req.get('X-Usuario') || ''
    let email
    try { email = decodeURIComponent(raw).trim() } catch { email = raw.trim() }
    if (!email) return res.status(401).json({ error: 'usuario', detalle: 'Indica tu email para continuar.' })
    req.usuario = email
    req.userId = null
    next()
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'auth', detalle: e.message })
  }
}
