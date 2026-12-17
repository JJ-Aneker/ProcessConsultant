import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { SIMBOLO, PALABRA } from './logoNagare'

// Piezas de marca compartidas por la landing y las páginas de acceso.

export const EMAIL_CONTACTO = 'nagare@aneker.es'
export const MAILTO_DEMO = `mailto:${EMAIL_CONTACTO}?subject=${encodeURIComponent('Solicitud de demo de Nagare')}`

// Símbolo del logo (versión piloto): panel, tres ondas y la línea que une los nodos.
// Los colores salen de nagare-tokens.css, así cambia solo con el tema.
export function LogoSimbolo({ height = 40 }) {
  const { viewBox, panel, ondas, grosor, linea, lineaAncho, nodos, radios } = SIMBOLO
  const [, , w, h] = viewBox.split(' ').map(Number)
  return (
    <svg height={height} width={Math.round((height * w) / h)} viewBox={viewBox}
      aria-hidden="true" focusable="false" className="ng-logo-svg">
      <rect {...panel} fill="var(--ng-logo-panel)" />
      <g fill="none" strokeWidth={grosor}>
        {ondas.map((d, i) => <path key={d} d={d} stroke={`var(--ng-logo-o${i + 1})`} />)}
      </g>
      <path d={linea} fill="none" stroke="var(--ng-logo-linea)" strokeWidth={lineaAncho} strokeLinecap="round" />
      {nodos.map(([cx, cy]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r={radios[0]} fill="var(--ng-logo-nodo-ext)" />
          <circle cx={cx} cy={cy} r={radios[1]} fill="var(--ng-logo-nodo-anillo)" />
          <circle cx={cx} cy={cy} r={radios[2]} fill="var(--ng-logo-nodo-int)" />
        </g>
      ))}
    </svg>
  )
}

// La palabra «nagare» con la tipografía del logo (vectorizada)
export function LogoPalabra({ height = 22 }) {
  const [, , w, h] = PALABRA.viewBox.split(' ').map(Number)
  return (
    <svg height={height} width={Math.round((height * w) / h)} viewBox={PALABRA.viewBox}
      aria-hidden="true" focusable="false" className="ng-logo-svg">
      <path d={PALABRA.d} fill="var(--ng-logo-palabra)" fillRule="evenodd" />
    </svg>
  )
}

export function Logo({ to = '/', onClick }) {
  return (
    <Link to={to} className="ng-logo" aria-label="Nagare, ir al inicio" onClick={onClick}>
      <LogoSimbolo height={46} />
      <LogoPalabra height={24} />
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
