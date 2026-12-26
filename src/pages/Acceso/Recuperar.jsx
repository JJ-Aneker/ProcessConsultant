import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase, supabaseActivo } from '../../services/supabaseClient'
import { EMAIL_CONTACTO, RUTA_DEMO } from '../Landing/Marca'
import MarcoAcceso, { CampoContrasena } from './MarcoAcceso'

const MIN_PASSWORD = 8
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const traducir = (err) => {
  const msg = err?.message || ''
  if (err?.name === 'TypeError' || /fetch|network/i.test(msg)) return 'No hay conexión con nuestro servidor. Comprueba tu conexión a internet y vuelve a probar.'
  if (/rate limit|too many|security purposes/i.test(msg)) return 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.'
  if (/should be different|same password/i.test(msg)) return 'La contraseña nueva tiene que ser distinta de la anterior.'
  if (/password should be at least/i.test(msg)) return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`
  return msg
}

const PASOS = {
  titulo: 'Cómo funciona',
  items: [
    ['Escribe tu correo', 'El mismo con el que entras en Nagare.'],
    ['Abre el enlace', 'Te llega en unos minutos. Mira también en el correo no deseado.'],
    ['Elige una contraseña', 'Y entras directamente en tu espacio.']
  ]
}

const ENLACE_DEMO = { to: RUTA_DEMO, texto: 'Solicitar una demo', corto: 'Pedir demo' }

// /recuperar: pide el enlace para elegir una contraseña nueva.
// La respuesta es la misma exista o no la cuenta, para no revelar qué correos están dados de alta.
export function Recuperar() {
  const [email, setEmail] = useState('')
  const [errorCampo, setErrorCampo] = useState(null)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [hecho, setHecho] = useState(false)
  const campo = useRef(null)
  const hechoRef = useRef(null)

  useEffect(() => { if (hecho) hechoRef.current?.focus() }, [hecho])

  if (!supabaseActivo) return <Navigate to="/entrar" replace />

  const correo = email.trim().toLowerCase()

  const enviar = async (e) => {
    e.preventDefault()
    if (enviando) return
    const problema = !correo ? 'Escribe tu correo.'
      : !EMAIL_RE.test(correo) ? 'Revisa el correo: debe tener el formato nombre@empresa.com.' : null
    setErrorCampo(problema)
    if (problema) { campo.current?.focus(); return }

    setError(null)
    setEnviando(true)
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(correo, {
        redirectTo: `${window.location.origin}/nueva-contrasena`
      })
      if (err) throw err
      setHecho(true)
    } catch (err2) {
      setError(traducir(err2))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <MarcoAcceso
      titulo="Recuperar contraseña"
      titular="Elige una contraseña nueva"
      entradilla="Te enviamos un enlace a tu correo para que elijas una contraseña nueva. También sirve si es la primera vez que entras."
      alternativa={<>¿La recuerdas? <Link to="/entrar" className="ng-inline-link">Inicia sesión</Link>.</>}
      pasos={PASOS}
      enlace={ENLACE_DEMO}
    >
      {hecho ? (
        <div className="ng-auth-done" role="status">
          <h2 ref={hechoRef} tabIndex={-1}>Revisa tu correo</h2>
          <p>Si hay una cuenta de Nagare con <strong>{correo}</strong>, te hemos enviado un enlace para elegir la contraseña. Caduca en una hora.</p>
          <p className="ng-form-help">¿No te llega? Mira en el correo no deseado o escríbenos a <a href={`mailto:${EMAIL_CONTACTO}`} className="ng-inline-link">{EMAIL_CONTACTO}</a>.</p>
          <Link to="/entrar" className="ng-btn ng-btn-outline">Volver a iniciar sesión</Link>
        </div>
      ) : (
        <form className="ng-form" onSubmit={enviar} noValidate aria-label="Recuperar contraseña">
          <div className="ng-field">
            <label htmlFor="ng-email">Correo de trabajo</label>
            <input id="ng-email" ref={campo} type="email" inputMode="email" autoComplete="username"
              spellCheck={false} maxLength={254} required
              aria-invalid={errorCampo ? true : undefined} aria-describedby={errorCampo ? 'ng-email-err' : undefined}
              value={email} onChange={e => { setEmail(e.target.value); setErrorCampo(null) }} />
            {errorCampo && <p className="ng-field-error" id="ng-email-err">{errorCampo}</p>}
          </div>

          <div aria-live="polite">
            {error && <p className="ng-alert ng-alert-error" role="alert">{error}</p>}
          </div>

          <button type="submit" className="ng-btn ng-btn-primary ng-btn-lg" disabled={enviando} aria-busy={enviando || undefined}>
            {enviando ? 'Enviando…' : 'Enviar el enlace'}
          </button>
        </form>
      )}
    </MarcoAcceso>
  )
}

// /nueva-contrasena: destino del enlace del correo. Supabase abre una sesión de
// recuperación al cargar la página; con ella se guarda la contraseña nueva.
export function NuevaContrasena() {
  const navigate = useNavigate()
  const [estado, setEstado] = useState('comprobando') // comprobando | listo | caducado
  const [password, setPassword] = useState('')
  const [errorCampo, setErrorCampo] = useState(null)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const campo = useRef(null)

  useEffect(() => {
    if (!supabaseActivo) return
    let vivo = true
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, session) => {
      if (vivo && session) setEstado('listo')
    })
    // El enlace trae los datos de la sesión en la URL; si al cabo de un momento no hay
    // sesión, el enlace ha caducado o ya se usó.
    supabase.auth.getSession().then(({ data }) => {
      if (!vivo) return
      if (data?.session) setEstado('listo')
      else setTimeout(() => vivo && setEstado(e => (e === 'comprobando' ? 'caducado' : e)), 2500)
    })
    return () => { vivo = false; sub?.subscription?.unsubscribe() }
  }, [])

  useEffect(() => { if (estado === 'listo') campo.current?.focus() }, [estado])

  if (!supabaseActivo) return <Navigate to="/entrar" replace />

  const guardar = async (e) => {
    e.preventDefault()
    if (enviando) return
    const problema = !password ? 'Elige una contraseña.'
      : password.length < MIN_PASSWORD ? `Usa al menos ${MIN_PASSWORD} caracteres.` : null
    setErrorCampo(problema)
    if (problema) { campo.current?.focus(); return }

    setError(null)
    setEnviando(true)
    try {
      const { data, error: err } = await supabase.auth.updateUser({ password })
      if (err) throw err
      const { data: aprobado } = await supabase.rpc('is_user_approved', { user_id: data.user.id })
      if (!aprobado) {
        await supabase.auth.signOut()
        setError('Contraseña guardada, pero tu cuenta aún no está aprobada. Te avisaremos cuando puedas entrar.')
        setEnviando(false)
        return
      }
      navigate('/inicio', { replace: true })
    } catch (err2) {
      setError(traducir(err2))
      setEnviando(false)
    }
  }

  return (
    <MarcoAcceso
      titulo="Nueva contraseña"
      titular="Elige tu contraseña"
      entradilla="Escribe la contraseña con la que entrarás a partir de ahora en Nagare."
      alternativa={<>¿Ya la tienes? <Link to="/entrar" className="ng-inline-link">Inicia sesión</Link>.</>}
      pasos={PASOS}
      enlace={ENLACE_DEMO}
    >
      {estado === 'caducado' ? (
        <div className="ng-auth-done" role="status">
          <h2 tabIndex={-1}>El enlace ya no vale</h2>
          <p>Ha caducado o ya se usó. Pide otro y ábrelo en este mismo navegador.</p>
          <Link to="/recuperar" className="ng-btn ng-btn-primary">Pedir otro enlace</Link>
        </div>
      ) : (
        <form className="ng-form" onSubmit={guardar} noValidate aria-label="Elegir contraseña">
          <div className="ng-field">
            <label htmlFor="ng-password">Contraseña nueva</label>
            <CampoContrasena id="ng-password" inputRef={campo} autoComplete="new-password"
              invalid={!!errorCampo} describedBy={errorCampo ? 'ng-password-err' : 'ng-password-hint'}
              value={password} onChange={e => { setPassword(e.target.value); setErrorCampo(null) }} />
            {errorCampo
              ? <p className="ng-field-error" id="ng-password-err">{errorCampo}</p>
              : <span id="ng-password-hint" className="ng-field-hint">Al menos {MIN_PASSWORD} caracteres.</span>}
          </div>

          <div aria-live="polite">
            {error && <p className="ng-alert ng-alert-error" role="alert">{error}</p>}
          </div>

          <button type="submit" className="ng-btn ng-btn-primary ng-btn-lg"
            disabled={enviando || estado !== 'listo'} aria-busy={enviando || estado === 'comprobando' || undefined}>
            {estado === 'comprobando' ? 'Comprobando el enlace…' : enviando ? 'Guardando…' : 'Guardar y entrar'}
          </button>
        </form>
      )}
    </MarcoAcceso>
  )
}
