import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

// Piezas de marca compartidas por la landing y las páginas de acceso.

export const EMAIL_CONTACTO = 'nagare@aneker.es'
export const MAILTO_DEMO = `mailto:${EMAIL_CONTACTO}?subject=${encodeURIComponent('Solicitud de demo de Nagare')}`

// Logotipo A: tres corrientes y un punto. Los colores salen de nagare-tokens.css,
// así cambia solo con el tema.
export function LogoSimbolo({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false" className="ng-logo-svg">
      <path d="M5 13c6-6 12 6 18 0s9-4 12-2" stroke="var(--ng-logo-1)" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <path d="M5 21c6-6 12 6 18 0s9-4 12-2" stroke="var(--ng-logo-2)" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <path d="M5 29c6-6 12 6 18 0" stroke="var(--ng-logo-3)" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <circle cx="31" cy="28" r="3" fill="var(--ng-logo-dot)" />
    </svg>
  )
}

export function Logo({ to = '/', onClick }) {
  return (
    <Link to={to} className="ng-logo" aria-label="Nagare, ir al inicio" onClick={onClick}>
      <LogoSimbolo />
      <span className="ng-logo-word">nagare</span>
    </Link>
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
