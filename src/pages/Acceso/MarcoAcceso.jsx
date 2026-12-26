import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Logo, Pie, SelectorTema, useNgTheme } from '../Landing/Marca'
import '../../styles/nagare-tokens.css'
import '../../styles/landing.css'

// Marco común de las páginas públicas de acceso (entrar, crear cuenta, solicitar demo):
// cabecera de marca, fondo azul de la portada con el texto a la izquierda y la tarjeta
// del formulario a la derecha, y el pie de la landing.
//   titulo     título de la pestaña del navegador
//   titular    H1 de la página; entradilla y alternativa van debajo
//   pasos      { titulo, items: [[título, detalle], …] }: lista numerada bajo el texto
//   enlace     { to, texto, corto? }: enlace de la cabecera (p. ej. «Solicitar una demo»);
//              «corto» se muestra en móvil, donde el texto entero no cabe en una línea
//   ancho      tarjeta más ancha (formulario de demo, a dos columnas)
export default function MarcoAcceso({ titulo, titular, entradilla, alternativa, pasos, enlace, ancho = false, children }) {
  const [tema, setTema] = useNgTheme()

  useEffect(() => {
    const anterior = document.title
    document.title = `${titulo} · Nagare`
    return () => { document.title = anterior }
  }, [titulo])

  return (
    <div className="ng ng-auth" data-ng-theme={tema}>
      <a href="#acceso" className="ng-skip">Saltar al formulario</a>
      <header className="ng-auth-bar">
        <div className="ng-container ng-auth-top">
          <Logo />
          <div className="ng-auth-actions">
            {enlace && (
              <Link to={enlace.to} className="ng-login" aria-label={enlace.corto ? enlace.texto : undefined}>
                {enlace.corto
                  ? <><span className="ng-only-wide">{enlace.texto}</span><span className="ng-only-narrow">{enlace.corto}</span></>
                  : enlace.texto}
              </Link>
            )}
            <SelectorTema tema={tema} setTema={setTema} />
          </div>
        </div>
      </header>

      <main className="ng-auth-main ng-dark">
        <div className="ng-hero-beams" aria-hidden="true" />
        <div className={`ng-container ng-auth-grid${ancho ? ' is-wide' : ''}`}>
          <div className="ng-auth-intro">
            <h1 className="ng-auth-title">{titular}</h1>
            {entradilla && <p className="ng-auth-lead">{entradilla}</p>}
            {alternativa && <p className="ng-auth-other">{alternativa}</p>}
          </div>

          <div className="ng-auth-card" id="acceso" tabIndex={-1}>{children}</div>

          {pasos && (
            <div className="ng-auth-steps">
              <p className="ng-auth-steps-title">{pasos.titulo}</p>
              <ol>
                {pasos.items.map(([t, d]) => (
                  <li key={t}>
                    <strong>{t}</strong>
                    <span>{d}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </main>

      <Pie />
    </div>
  )
}

// Selector «Iniciar sesión / Solicitar acceso» de la tarjeta: son dos páginas, así que
// cada pestaña es un enlace y la activa lleva aria-current.
export function PestanasAcceso() {
  return (
    <nav className="ng-seg" aria-label="Acceso">
      <NavLink to="/entrar" replace className={({ isActive }) => (isActive ? 'is-active' : '')}>Iniciar sesión</NavLink>
      <NavLink to="/solicitar-acceso" replace className={({ isActive }) => (isActive ? 'is-active' : '')}>Solicitar acceso</NavLink>
    </nav>
  )
}

// Campo de contraseña con botón «Mostrar / Ocultar»
export function CampoContrasena({ id, value, onChange, autoComplete, describedBy, invalid, inputRef }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="ng-pass">
      <input id={id} ref={inputRef} type={visible ? 'text' : 'password'} autoComplete={autoComplete} required
        aria-describedby={describedBy} aria-invalid={invalid || undefined}
        value={value} onChange={onChange} />
      <button type="button" className="ng-pass-toggle" aria-pressed={visible} aria-controls={id}
        onClick={() => setVisible(v => !v)}>
        {visible ? 'Ocultar' : 'Mostrar'}
      </button>
    </div>
  )
}
