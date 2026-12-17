import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase, supabaseActivo } from '../../services/supabaseClient'
import { EMAIL_CONTACTO } from '../Landing/Marca'
import MarcoAcceso from './MarcoAcceso'

const MIN_PASSWORD = 8

const traducir = (msg = '') => {
  if (/already registered|already exists/i.test(msg)) return 'Ya existe una cuenta con ese email. Prueba a iniciar sesión.'
  if (/password should be at least/i.test(msg)) return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`
  if (/invalid.*email|unable to validate email/i.test(msg)) return 'Ese email no parece válido.'
  if (/rate limit|too many/i.test(msg)) return 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.'
  return msg
}

// Crear cuenta con Supabase. La cuenta queda pendiente de aprobación: el perfil se crea
// con approved = false (trigger handle_new_user, compartido con TheJTool) y no se puede
// entrar hasta que un administrador la apruebe.
export default function CrearCuenta() {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [hecho, setHecho] = useState(false)

  // En modo local no hay registro: basta con el email al entrar
  if (!supabaseActivo) return <Navigate to="/entrar" replace />

  const correo = email.trim().toLowerCase()
  const ok = nombre.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) && password.length >= MIN_PASSWORD

  const enviar = async (e) => {
    e.preventDefault()
    if (!ok || enviando) return
    setError(null)
    setEnviando(true)
    try {
      const partes = nombre.trim().split(/\s+/)
      const { data, error: err } = await supabase.auth.signUp({
        email: correo,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/entrar`,
          data: { name: partes[0] || '', surname: partes.slice(1).join(' ') }
        }
      })
      if (err) throw err
      // Si el proyecto no pide confirmar el email, signUp abre sesión: se cierra, porque
      // la cuenta aún no está aprobada.
      if (data?.session) await supabase.auth.signOut()
      setHecho(true)
    } catch (err2) {
      setError(traducir(err2.message))
    } finally {
      setEnviando(false)
    }
  }

  if (hecho) {
    return (
      <MarcoAcceso titulo="Cuenta creada">
        <h1>Revisa tu correo</h1>
        <p className="ng-auth-sub">
          Te hemos enviado un enlace a <strong>{correo}</strong> para confirmar tu email.
        </p>
        <p className="ng-alert ng-alert-ok" style={{ marginTop: 20 }}>
          Tu cuenta queda pendiente de aprobación. Cuando la activemos podrás iniciar sesión con tu email y tu contraseña.
        </p>
        <p className="ng-auth-alt">
          ¿Dudas? Escríbenos a <a href={`mailto:${EMAIL_CONTACTO}`}>{EMAIL_CONTACTO}</a>
        </p>
        <p className="ng-auth-alt" style={{ marginTop: 8 }}><Link to="/">Volver a la página principal</Link></p>
      </MarcoAcceso>
    )
  }

  return (
    <MarcoAcceso titulo="Crear cuenta">
      <h1>Crear cuenta</h1>
      <p className="ng-auth-sub">Tras confirmar tu email, revisamos la solicitud y activamos la cuenta.</p>

      <form className="ng-form" onSubmit={enviar} noValidate>
        <div className="ng-field">
          <label htmlFor="ng-nombre">Nombre y apellidos</label>
          <input id="ng-nombre" type="text" autoComplete="name" autoFocus required
            value={nombre} onChange={e => setNombre(e.target.value)} />
        </div>
        <div className="ng-field">
          <label htmlFor="ng-email">Email de trabajo</label>
          <input id="ng-email" type="email" autoComplete="email" required
            value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div className="ng-field">
          <label htmlFor="ng-password">Contraseña</label>
          <input id="ng-password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD}
            aria-describedby="ng-password-hint"
            value={password} onChange={e => setPassword(e.target.value)} />
          <span id="ng-password-hint" className="ng-field-hint">Al menos {MIN_PASSWORD} caracteres.</span>
        </div>

        <div aria-live="polite">
          {error && <p className="ng-alert ng-alert-error" role="alert">{error}</p>}
        </div>

        <button type="submit" className="ng-btn ng-btn-primary" disabled={!ok || enviando}>
          {enviando ? 'Creando la cuenta…' : 'Crear cuenta'}
        </button>
      </form>

      <p className="ng-auth-alt">¿Ya tienes cuenta? <Link to="/entrar">Iniciar sesión</Link></p>
    </MarcoAcceso>
  )
}
