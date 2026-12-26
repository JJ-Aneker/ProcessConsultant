import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { EMAIL_CONTACTO } from '../Landing/Marca'
import { LIMITES, normalizar, validar } from '../../utils/solicitudDemo'
import MarcoAcceso from './MarcoAcceso'

const INICIAL = { nombre: '', empresa: '', email: '', telefono: '', mensaje: '', acepta: false }
const ORDEN = ['nombre', 'empresa', 'email', 'telefono', 'mensaje', 'acepta']

const PASOS = {
  titulo: 'Qué esperar',
  items: [
    ['Te escribimos para fijar la fecha.', 'Por correo, al que nos indiques en el formulario.'],
    ['Una videollamada de unos 30 minutos.', 'Vemos cómo Nagare analiza un proceso real de tu empresa.'],
    ['Trae un proceso que os cueste.', 'Un procedimiento en Word, un diagrama o simplemente cómo lo hacéis hoy.']
  ]
}

function mensajeError(err, status) {
  const sinRed = (typeof navigator !== 'undefined' && navigator.onLine === false) || err?.name === 'TypeError'
  if (sinRed) return `No hay conexión con nuestro servidor. Comprueba tu conexión y vuelve a enviar: tus datos siguen en el formulario. También puedes escribirnos a ${EMAIL_CONTACTO}.`
  if (status === 429) return 'Has enviado varias solicitudes seguidas. Espera unos minutos y vuelve a probar.'
  if (status === 400) return 'Algún dato no tiene el formato esperado. Revisa los campos marcados y vuelve a enviar.'
  return `No hemos podido registrar tu solicitud por un problema nuestro. Inténtalo de nuevo en unos minutos o escríbenos a ${EMAIL_CONTACTO}: tus datos siguen en el formulario.`
}

// «Solicitar una demo»: guarda la solicitud y envía la confirmación por correo (POST /api/demo)
export default function SolicitarDemo() {
  const [form, setForm] = useState(INICIAL)
  const [errores, setErrores] = useState({})
  const [estado, setEstado] = useState('inicial') // inicial | enviando | hecho | error
  const [error, setError] = useState('')
  const [resultado, setResultado] = useState(null)
  const refs = useRef({})
  const alertaRef = useRef(null)
  const hechoRef = useRef(null)
  const trampaRef = useRef(null)
  const inicio = useRef(Date.now())

  useEffect(() => {
    if (estado === 'error') alertaRef.current?.focus()
    if (estado === 'hecho') hechoRef.current?.focus()
  }, [estado])

  const cambiar = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm(f => ({ ...f, [campo]: valor }))
    if (errores[campo]) setErrores(p => ({ ...p, [campo]: undefined }))
  }

  const enviar = async (e) => {
    e.preventDefault()
    if (estado === 'enviando') return
    const datos = normalizar(form)
    const encontrados = validar(datos)
    setErrores(encontrados)
    const primero = ORDEN.find(k => encontrados[k])
    if (primero) { refs.current[primero]?.focus(); return }

    setEstado('enviando')
    setError('')
    let status = 0
    try {
      const res = await fetch('/api/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...datos,
          web: trampaRef.current?.value || '',
          transcurrido: Date.now() - inicio.current,
          origen: window.location.href
        })
      })
      status = res.status
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.ok) {
        if (json.campos) setErrores(json.campos)
        throw new Error(json.detalle || `HTTP ${res.status}`)
      }
      setResultado({ email: datos.email, correo: !!json.correo })
      setForm(INICIAL)
      setEstado('hecho')
    } catch (err) {
      setError(mensajeError(err, status))
      setEstado('error')
    }
  }

  const props = (campo) => ({
    id: `d-${campo}`,
    ref: el => (refs.current[campo] = el),
    'aria-invalid': errores[campo] ? true : undefined,
    'aria-describedby': errores[campo] ? `d-${campo}-err` : undefined
  })
  const ErrorCampo = ({ campo }) => errores[campo] ? <p className="ng-field-error" id={`d-${campo}-err`}>{errores[campo]}</p> : null

  return (
    <MarcoAcceso
      titulo={estado === 'hecho' ? 'Solicitud enviada' : 'Solicitar una demo'}
      titular="Solicita una demo"
      entradilla="Te enseñamos Nagare con un proceso real de tu empresa: lo analizamos juntos y ves el mapa, los atascos y el plan de mejora que te devuelve. Déjanos tus datos y te contactamos para fijar una fecha."
      alternativa={<>¿Prefieres probar por tu cuenta? <Link to="/solicitar-acceso" className="ng-inline-link">Solicita acceso</Link>.</>}
      pasos={PASOS}
      enlace={{ to: '/entrar', texto: 'Iniciar sesión' }}
      ancho
    >
      {estado === 'hecho' ? (
        <div className="ng-auth-done" role="status">
          <h2 ref={hechoRef} tabIndex={-1}>Solicitud enviada</h2>
          {resultado?.correo ? (
            <p>Gracias. Te hemos enviado la confirmación a <strong>{resultado.email}</strong> y te escribiremos desde ese mismo correo para concretar la demo.</p>
          ) : (
            <p>Gracias. Te escribiremos a <strong>{resultado?.email}</strong> para concretar la demo.</p>
          )}
          <p className="ng-form-help">Si no ves nuestro correo en unos minutos, revisa la carpeta de correo no deseado.</p>
          <Link to="/" className="ng-btn ng-btn-primary">Volver al inicio</Link>
        </div>
      ) : (
        <form className="ng-form ng-form-grid" onSubmit={enviar} noValidate aria-label="Solicitud de demo" aria-describedby="d-nota">
          <p className="ng-form-note ng-span-2" id="d-nota">Todos los campos son obligatorios salvo los marcados como opcionales.</p>

          <div className="ng-field">
            <label htmlFor="d-nombre">Nombre y apellidos</label>
            <input {...props('nombre')} autoComplete="name" maxLength={LIMITES.nombre} required
              value={form.nombre} onChange={cambiar('nombre')} />
            <ErrorCampo campo="nombre" />
          </div>
          <div className="ng-field">
            <label htmlFor="d-empresa">Empresa</label>
            <input {...props('empresa')} autoComplete="organization" maxLength={LIMITES.empresa} required
              value={form.empresa} onChange={cambiar('empresa')} />
            <ErrorCampo campo="empresa" />
          </div>
          <div className="ng-field">
            <label htmlFor="d-email">Correo de trabajo</label>
            <input {...props('email')} type="email" inputMode="email" autoComplete="email" spellCheck={false}
              maxLength={LIMITES.email} required value={form.email} onChange={cambiar('email')} />
            <ErrorCampo campo="email" />
          </div>
          <div className="ng-field">
            <label htmlFor="d-telefono">Teléfono <span className="ng-optional">(opcional)</span></label>
            <input {...props('telefono')} type="tel" autoComplete="tel" maxLength={LIMITES.telefono}
              value={form.telefono} onChange={cambiar('telefono')} />
            <ErrorCampo campo="telefono" />
          </div>
          <div className="ng-field ng-span-2">
            <label htmlFor="d-mensaje">¿Qué proceso te gustaría ver? <span className="ng-optional">(opcional)</span></label>
            <textarea {...props('mensaje')} rows={4} maxLength={LIMITES.mensaje}
              aria-describedby={errores.mensaje ? 'd-mensaje-err' : 'd-mensaje-cuenta'}
              value={form.mensaje} onChange={cambiar('mensaje')} />
            <p className="ng-field-hint ng-field-count" id="d-mensaje-cuenta">{form.mensaje.length} / {LIMITES.mensaje} caracteres</p>
            <ErrorCampo campo="mensaje" />
          </div>

          {/* Campo trampa para bots: invisible y fuera del orden de tabulación */}
          <div className="ng-hp" aria-hidden="true">
            <label htmlFor="d-web">Web</label>
            <input id="d-web" ref={trampaRef} type="text" name="web" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>

          <div className="ng-span-2">
            <label className="ng-check">
              <input type="checkbox" {...props('acepta')} required checked={form.acepta} onChange={cambiar('acepta')} />
              <span>
                Acepto que Aneker use estos datos solo para contactarme sobre la demo, según la{' '}
                <a href="https://aneker.es/privacidad/" target="_blank" rel="noopener noreferrer" className="ng-inline-link">
                  política de privacidad<span className="ng-sr"> (se abre en otra pestaña)</span>
                </a>.
              </span>
            </label>
            <ErrorCampo campo="acepta" />
          </div>

          {estado === 'error' && (
            <p className="ng-alert ng-alert-error ng-span-2" role="alert" tabIndex={-1} ref={alertaRef}>{error}</p>
          )}

          <button type="submit" className="ng-btn ng-btn-primary ng-btn-lg ng-span-2"
            disabled={estado === 'enviando'} aria-busy={estado === 'enviando' || undefined}>
            {estado === 'enviando' ? 'Enviando…' : 'Enviar solicitud'}
          </button>
        </form>
      )}
    </MarcoAcceso>
  )
}
