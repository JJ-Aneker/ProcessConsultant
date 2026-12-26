import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase, supabaseActivo } from '../../services/supabaseClient'
import { EMAIL_CONTACTO, RUTA_DEMO } from '../Landing/Marca'
import MarcoAcceso, { PestanasAcceso, CampoContrasena } from './MarcoAcceso'

const MIN_PASSWORD = 8
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const traducir = (err) => {
  const msg = err?.message || ''
  if (err?.name === 'TypeError' || /fetch|network/i.test(msg)) return 'No hay conexión con nuestro servidor. Comprueba tu conexión a internet y vuelve a probar.'
  if (/already registered|already exists|already been registered/i.test(msg)) return 'Ya existe una cuenta con ese correo. Prueba a iniciar sesión.'
  if (/password should be at least/i.test(msg)) return `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`
  if (/invalid.*email|unable to validate email/i.test(msg)) return 'Ese correo no parece válido.'
  if (/rate limit|too many/i.test(msg)) return 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.'
  return msg
}

const PASOS = {
  titulo: 'Cómo es el acceso',
  items: [
    ['Confirma tu correo', 'Te enviamos un enlace en cuanto envíes la solicitud.'],
    ['Te damos acceso a tu empresa', 'Revisamos cada solicitud a mano y te avisamos.'],
    ['Empieza con un proceso real', 'Nagare te pregunta como lo haría un consultor.']
  ]
}

// Solicitar acceso con Supabase. La cuenta queda pendiente: el perfil se crea sin aprobar y
// sin empresa (trigger nagare_nuevo_usuario, que guarda también la empresa indicada) y no se
// puede entrar hasta que un superadministrador la asigna a una empresa en «Empresas».
// Si tu empresa ya usa Nagare, lo normal es que su administrador te invite.
export default function CrearCuenta() {
  const [nombre, setNombre] = useState('')
  const [empresa, setEmpresa] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errores, setErrores] = useState({})
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [hecho, setHecho] = useState(false)
  const refs = useRef({})
  const hechoRef = useRef(null)

  useEffect(() => { if (hecho) hechoRef.current?.focus() }, [hecho])

  // En modo local no hay registro: basta con el email al entrar
  if (!supabaseActivo) return <Navigate to="/entrar" replace />

  const correo = email.trim().toLowerCase()

  const validar = () => {
    const e = {}
    if (nombre.trim().length < 2) e.nombre = 'Escribe tu nombre y apellidos.'
    if (empresa.trim().length < 2) e.empresa = 'Escribe el nombre de tu empresa.'
    if (!correo) e.email = 'Escribe tu correo de trabajo.'
    else if (!EMAIL_RE.test(correo)) e.email = 'Revisa el correo: debe tener el formato nombre@empresa.com.'
    if (!password) e.password = 'Elige una contraseña.'
    else if (password.length < MIN_PASSWORD) e.password = `Usa al menos ${MIN_PASSWORD} caracteres.`
    return e
  }

  const enviar = async (e) => {
    e.preventDefault()
    if (enviando) return
    const encontrados = validar()
    setErrores(encontrados)
    const primero = ['nombre', 'empresa', 'email', 'password'].find(k => encontrados[k])
    if (primero) { refs.current[primero]?.focus(); return }

    setError(null)
    setEnviando(true)
    try {
      const partes = nombre.trim().split(/\s+/)
      const { data, error: err } = await supabase.auth.signUp({
        email: correo,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/entrar`,
          data: { name: partes[0] || '', surname: partes.slice(1).join(' '), empresa: empresa.trim().slice(0, 160) }
        }
      })
      if (err) throw err
      // Si el proyecto no pide confirmar el email, signUp abre sesión: se cierra, porque
      // la cuenta aún no está aprobada.
      if (data?.session) await supabase.auth.signOut()
      setHecho(true)
    } catch (err2) {
      setError(traducir(err2))
    } finally {
      setEnviando(false)
    }
  }

  const limpiarError = (campo) => errores[campo] && setErrores(p => ({ ...p, [campo]: undefined }))
  const props = (campo) => ({
    id: `ng-${campo}`,
    ref: el => (refs.current[campo] = el),
    'aria-invalid': errores[campo] ? true : undefined,
    'aria-describedby': errores[campo] ? `ng-${campo}-err` : undefined
  })
  const ErrorCampo = ({ campo }) => errores[campo] ? <p className="ng-field-error" id={`ng-${campo}-err`}>{errores[campo]}</p> : null

  return (
    <MarcoAcceso
      titulo={hecho ? 'Solicitud enviada' : 'Solicitar acceso'}
      titular="Solicita acceso"
      entradilla="Ordena tus procesos antes de automatizarlos: Nagare te devuelve el mapa, los atascos y un plan de mejora que tu equipo puede aplicar."
      alternativa={<>¿Ya tienes cuenta? <Link to="/entrar" className="ng-inline-link">Inicia sesión</Link>.</>}
      pasos={PASOS}
      enlace={{ to: RUTA_DEMO, texto: 'Solicitar una demo', corto: 'Pedir demo' }}
    >
      {hecho ? (
        <div className="ng-auth-done" role="status">
          <h2 ref={hechoRef} tabIndex={-1}>Revisa tu correo</h2>
          <p>Te hemos enviado un enlace a <strong>{correo}</strong> para confirmar tu correo.</p>
          <p className="ng-alert ng-alert-ok">
            Tu solicitud queda pendiente. Cuando te demos acceso a tu empresa podrás iniciar sesión con tu correo y tu contraseña.
          </p>
          <p className="ng-form-help">¿Dudas? Escríbenos a <a href={`mailto:${EMAIL_CONTACTO}`} className="ng-inline-link">{EMAIL_CONTACTO}</a>.</p>
          <Link to="/" className="ng-btn ng-btn-outline">Volver al inicio</Link>
        </div>
      ) : (
        <form className="ng-form" onSubmit={enviar} noValidate aria-label="Solicitar acceso">
          <PestanasAcceso />

          <div className="ng-field">
            <label htmlFor="ng-nombre">Nombre y apellidos</label>
            <input {...props('nombre')} type="text" autoComplete="name" maxLength={120} required
              value={nombre} onChange={e => { setNombre(e.target.value); limpiarError('nombre') }} />
            <ErrorCampo campo="nombre" />
          </div>
          <div className="ng-field">
            <label htmlFor="ng-empresa">Empresa</label>
            <input {...props('empresa')} type="text" autoComplete="organization" maxLength={160} required
              value={empresa} onChange={e => { setEmpresa(e.target.value); limpiarError('empresa') }} />
            <ErrorCampo campo="empresa" />
          </div>
          <div className="ng-field">
            <label htmlFor="ng-email">Correo de trabajo</label>
            <input {...props('email')} type="email" inputMode="email" autoComplete="email" spellCheck={false} maxLength={254} required
              value={email} onChange={e => { setEmail(e.target.value); limpiarError('email') }} />
            <ErrorCampo campo="email" />
          </div>
          <div className="ng-field">
            <label htmlFor="ng-password">Contraseña</label>
            <CampoContrasena id="ng-password" inputRef={el => (refs.current.password = el)}
              autoComplete="new-password" invalid={!!errores.password}
              describedBy={errores.password ? 'ng-password-err' : 'ng-password-hint'}
              value={password} onChange={e => { setPassword(e.target.value); limpiarError('password') }} />
            {errores.password
              ? <ErrorCampo campo="password" />
              : <span id="ng-password-hint" className="ng-field-hint">Al menos {MIN_PASSWORD} caracteres.</span>}
          </div>

          <div aria-live="polite">
            {error && <p className="ng-alert ng-alert-error" role="alert">{error}</p>}
          </div>

          <button type="submit" className="ng-btn ng-btn-primary ng-btn-lg" disabled={enviando} aria-busy={enviando || undefined}>
            {enviando ? 'Enviando la solicitud…' : 'Solicitar acceso'}
          </button>
          <p className="ng-form-help">Si tu empresa ya usa Nagare, pide a su administrador que te invite: es más rápido.</p>
        </form>
      )}
    </MarcoAcceso>
  )
}
