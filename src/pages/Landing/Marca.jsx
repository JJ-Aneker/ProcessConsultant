import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

// Piezas de marca compartidas por la landing y las páginas de acceso.

export const EMAIL_CONTACTO = 'nagare@aneker.es'
// Formulario de demo (guarda la solicitud y envía la confirmación por correo)
export const RUTA_DEMO = '/solicitar-demo'

// Logotipo definitivo (public/brand/LEEME.md): versión horizontal transparente, con el texto
// en trazos. Solo existe para fondo oscuro: va siempre sobre --ng-brand-bg.
const LOGOTIPO = '/brand/nagare-logotipo-horizontal-transparente.svg'
const PROPORCION = 992.3 / 294.5

export function Marca({ height = 44, alt = 'Nagare · The Process Consultant' }) {
  return (
    <img src={LOGOTIPO} alt={alt} height={height} width={Math.round(height * PROPORCION)} className="ng-brand" />
  )
}

// Logo enlazado al inicio, para las cabeceras
export function Logo({ to = '/', onClick }) {
  return (
    <Link to={to} className="ng-logo" aria-label="Nagare, ir al inicio" onClick={onClick}>
      <Marca alt="" />
    </Link>
  )
}

// Pie común de la landing y las páginas de acceso
export function Pie() {
  return (
    <footer className="ng-footer ng-dark">
      <div className="ng-container ng-footer-row">
        <Marca height={40} />
        <span>The Process Consultant · Un producto de Aneker</span>
        <span className="ng-footer-end">© 2026 Aneker · <a href={`mailto:${EMAIL_CONTACTO}`}>{EMAIL_CONTACTO}</a></span>
      </div>
    </footer>
  )
}

export function IconoFlecha() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="ng-arrow">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

const CLAVE_TEMA = 'nagare-theme'

function temaGuardado() {
  try {
    const v = localStorage.getItem(CLAVE_TEMA)
    return v === 'dark' || v === 'light' ? v : null
  } catch {
    return null
  }
}

function temaSistema() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

// Tema claro/oscuro de las páginas públicas. Sin elección guardada sigue al sistema.
// Se aplica en el contenedor .ng (no en <html>), para no pisar el tema de la app.
export function useNgTheme() {
  const [tema, setTemaState] = useState(() => temaGuardado() || temaSistema())

  useEffect(() => {
    if (temaGuardado() || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const alCambiar = (e) => !temaGuardado() && setTemaState(e.matches ? 'dark' : 'light')
    mq.addEventListener('change', alCambiar)
    return () => mq.removeEventListener('change', alCambiar)
  }, [])

  const setTema = useCallback((siguiente) => {
    setTemaState(siguiente)
    try { localStorage.setItem(CLAVE_TEMA, siguiente) } catch { /* el tema dura solo esta visita */ }
  }, [])

  return [tema, setTema]
}

function IconoSol() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

function IconoLuna() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  )
}

export function SelectorTema({ tema, setTema, className = '' }) {
  return (
    <div className={`ng-theme ${className}`.trim()} role="group" aria-label="Tema">
      <button type="button" className={tema === 'light' ? 'is-active' : ''} aria-pressed={tema === 'light'}
        aria-label="Tema claro" onClick={() => setTema('light')}>
        <IconoSol />
      </button>
      <button type="button" className={tema === 'dark' ? 'is-active' : ''} aria-pressed={tema === 'dark'}
        aria-label="Tema oscuro" onClick={() => setTema('dark')}>
        <IconoLuna />
      </button>
    </div>
  )
}
