import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, supabaseActivo } from '../../services/supabaseClient'
import MarcoAcceso from './MarcoAcceso'

const traducir = (msg = '') => {
  if (/invalid login credentials/i.test(msg)) return 'Email o contraseña incorrectos.'
  if (/email not confirmed/i.test(msg)) return 'Tu email aún no está confirmado. Revisa el correo que te enviamos al crear la cuenta.'
  return msg
}

// Solo se vuelve a rutas internas de la app (nada de //otro-dominio)
export const rutaSegura = (ruta) => (ruta && ruta.startsWith('/') && !ruta.startsWith('//') ? ruta : '/inicio')

// Iniciar sesión.
// - Con Supabase: email y contraseña; solo entran las cuentas aprobadas por un administrador.
// - Sin Supabase (solo en local): basta con el email.
// Al entrar, la ruta /entrar redirige sola a ?volver= (ver App.jsx).
export default function Entrar({ onListo }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const ok = email.trim().length >= 3 && (!supabaseActivo || password.length > 0)
  const terminar = (correo) => onListo(correo)

  const enviar = async (e) => {
    e.preventDefault()
    if (!ok || enviando) return
    const correo = email.trim().toLowerCase()
    if (!supabaseActivo) return terminar(correo)

    setError(null)
    setEnviando(true)
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email: correo, password })
      if (err) throw err
      const { data: aprobado, error: rpcError } = await supabase.rpc('is_user_approved', { user_id: data.user.id })
      if (rpcError) throw new Error('No se pudo comprobar si tu cuenta está aprobada.')
      if (!aprobado) {
        await supabase.auth.signOut()
        throw new Error('Tu cuenta aún no está aprobada. Te avisaremos cuando puedas entrar.')
      }
      terminar(data.user.email)
    } catch (err2) {
      setError(traducir(err2.message))
      setEnviando(false)
    }
  }

  return (
    <MarcoAcceso titulo="Iniciar sesión">
      <h1>Iniciar sesión</h1>
      <p className="ng-auth-sub">
        {supabaseActivo
          ? 'Entra con tu email y tu contraseña.'
          : 'Modo local: tus análisis se guardan en este equipo con tu email.'}
      </p>

      <form className="ng-form" onSubmit={enviar} noValidate>
        <div className="ng-field">
          <label htmlFor="ng-email">Email</label>
          <input id="ng-email" type="email" autoComplete="username" autoFocus required
            value={email} onChange={e => setEmail(e.target.value)} />
        </div>

        {supabaseActivo && (
          <div className="ng-field">
            <label htmlFor="ng-password">Contraseña</label>
            <input id="ng-password" type="password" autoComplete="current-password" required
              value={password} onChange={e => setPassword(e.target.value)} />
          </div>
        )}

        <div aria-live="polite">
          {error && <p className="ng-alert ng-alert-error" role="alert">{error}</p>}
        </div>

        <button type="submit" className="ng-btn ng-btn-primary" disabled={!ok || enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      {supabaseActivo && (
        <p className="ng-auth-alt">¿Aún no tienes cuenta? <Link to="/crear-cuenta">Crear cuenta</Link></p>
      )}
    </MarcoAcceso>
  )
}
