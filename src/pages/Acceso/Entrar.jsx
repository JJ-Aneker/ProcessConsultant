import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, supabaseActivo } from '../../services/supabaseClient'
import { EMAIL_CONTACTO, RUTA_DEMO } from '../Landing/Marca'
import MarcoAcceso, { PestanasAcceso, CampoContrasena } from './MarcoAcceso'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const traducir = (err) => {
  const msg = err?.message || ''
  if (err?.name === 'TypeError' || /fetch|network/i.test(msg)) return 'No hay conexión con nuestro servidor. Comprueba tu conexión a internet y vuelve a probar.'
  if (/invalid login credentials/i.test(msg)) return 'El correo o la contraseña no son correctos.'
  if (/email not confirmed/i.test(msg)) return 'Aún no has confirmado tu correo. Abre el enlace que te enviamos al crear la cuenta.'
  if (/rate limit|too many/i.test(msg)) return 'Demasiados intentos seguidos. Espera un minuto y vuelve a probar.'
  return msg
}

// Solo se vuelve a rutas internas de la app (nada de //otro-dominio)
export const rutaSegura = (ruta) => (ruta && ruta.startsWith('/') && !ruta.startsWith('//') ? ruta : '/inicio')

const PASOS = {
  titulo: 'En tu espacio',
  items: [
    ['Tus análisis guardados', 'Retoma cualquier proceso donde lo dejaste.'],
    ['La biblioteca del equipo', 'Los análisis que tus compañeros han publicado.'],
    ['Herramientas rápidas', 'Documentar, diagnosticar u optimizar un proceso en minutos.']
  ]
}

// Iniciar sesión.
// - Con Supabase: email y contraseña; solo entran las cuentas aprobadas por un administrador.
// - Sin Supabase (solo en local): basta con el email.
// Al entrar, la ruta /entrar redirige sola a ?volver= (ver App.jsx).
export default function Entrar({ onListo }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errores, setErrores] = useState({})
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const refs = useRef({})

  const validar = () => {
    const e = {}
    const correo = email.trim()
    if (!correo) e.email = 'Escribe tu correo.'
    else if (!EMAIL_RE.test(correo)) e.email = 'Revisa el correo: debe tener el formato nombre@empresa.com.'
    if (supabaseActivo && !password) e.password = 'Escribe tu contraseña.'
    return e
  }

  const enviar = async (e) => {
    e.preventDefault()
    if (enviando) return
    const encontrados = validar()
    setErrores(encontrados)
    const primero = ['email', 'password'].find(k => encontrados[k])
    if (primero) { refs.current[primero]?.focus(); return }

    const correo = email.trim().toLowerCase()
    if (!supabaseActivo) return onListo(correo)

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
      onListo(data.user.email)
    } catch (err2) {
      setError(traducir(err2))
      setEnviando(false)
    }
  }

  const limpiarError = (campo) => errores[campo] && setErrores(p => ({ ...p, [campo]: undefined }))

  return (
    <MarcoAcceso
      titulo="Iniciar sesión"
      titular="Inicia sesión"
      entradilla={supabaseActivo
        ? 'Entra en tu espacio de Nagare para seguir con tus análisis, mapas de proceso y planes de mejora.'
        : 'Modo local: tus análisis se guardan en este equipo con tu correo.'}
      alternativa={supabaseActivo && <>¿Aún no tienes cuenta? <Link to="/crear-cuenta" className="ng-inline-link">Crea una cuenta</Link>.</>}
      pasos={PASOS}
      enlace={{ to: RUTA_DEMO, texto: 'Solicitar una demo', corto: 'Pedir demo' }}
    >
      <form className="ng-form" onSubmit={enviar} noValidate aria-label="Iniciar sesión">
        {supabaseActivo && <PestanasAcceso />}

        <div className="ng-field">
          <label htmlFor="ng-email">Correo de trabajo</label>
          <input id="ng-email" ref={el => (refs.current.email = el)} type="email" inputMode="email"
            autoComplete="username" spellCheck={false} maxLength={254} required
            aria-invalid={errores.email ? true : undefined} aria-describedby={errores.email ? 'ng-email-err' : undefined}
            value={email} onChange={e => { setEmail(e.target.value); limpiarError('email') }} />
          {errores.email && <p className="ng-field-error" id="ng-email-err">{errores.email}</p>}
        </div>

        {supabaseActivo && (
          <div className="ng-field">
            <label htmlFor="ng-password">Contraseña</label>
            <CampoContrasena id="ng-password" inputRef={el => (refs.current.password = el)}
              autoComplete="current-password" invalid={!!errores.password}
              describedBy={errores.password ? 'ng-password-err' : undefined}
              value={password} onChange={e => { setPassword(e.target.value); limpiarError('password') }} />
            {errores.password && <p className="ng-field-error" id="ng-password-err">{errores.password}</p>}
          </div>
        )}

        <div aria-live="polite">
          {error && <p className="ng-alert ng-alert-error" role="alert">{error}</p>}
        </div>

        <button type="submit" className="ng-btn ng-btn-primary ng-btn-lg" disabled={enviando} aria-busy={enviando || undefined}>
          {enviando ? 'Entrando…' : 'Iniciar sesión'}
        </button>

        {supabaseActivo && (
          <p className="ng-form-help">
            <Link to="/recuperar" className="ng-inline-link">¿Has olvidado tu contraseña?</Link>
            {' '}¿Otro problema? Escríbenos a <a href={`mailto:${EMAIL_CONTACTO}`} className="ng-inline-link">{EMAIL_CONTACTO}</a>.
          </p>
        )}
      </form>
    </MarcoAcceso>
  )
}
