import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ModesTabs from './ModesTabs'
import FAQ from './FAQ'
import NagareMark from './NagareMark'
import { Logo, Marca, SelectorTema, IconoFlecha, useNgTheme, EMAIL_CONTACTO, MAILTO_DEMO } from './Marca'
import '../../styles/nagare-tokens.css'
import '../../styles/landing.css'

const NAV = [
  { href: '#como-funciona', label: 'Cómo funciona' },
  { href: '#modos', label: 'Qué puedes hacer' },
  { href: '#confianza', label: 'Seguridad' },
  { href: '#faq', label: 'Preguntas' }
]

const PASOS = [
  ['01', 'Lo cuentas', 'Un formulario guiado te hace las preguntas de un consultor: quién hace cada paso, con qué sistema y qué suele fallar.'],
  ['02', 'Nagare pone el contexto', 'Cruza tus respuestas con cómo está organizada tu empresa: áreas, roles, herramientas y aprobaciones.'],
  ['03', 'La IA lo analiza', 'Detecta esperas, pasos repetidos, dobles entradas, controles que faltan y decisiones sin dueño.'],
  ['04', 'Recibes el plan', 'Mapa, problemas priorizados, propuesta de mejora y checklist de control, listos para compartir.']
]

// Ejemplo genérico de contexto: ningún cliente real
const CONTEXTO = [
  ['Áreas y roles', ['Ventas', 'Administración de ventas', 'Operaciones', 'Finanzas', 'Compras']],
  ['Sistemas', ['CRM', 'Configurador de precios', 'ERP', 'Gestor documental y de flujos']],
  ['Reglas de la casa', ['Quién aprueba qué', 'Plazos internos', 'Controles obligatorios']]
]

// Cada tarjeta lleva un brillo de color distinto: acero, salvia, acero claro y teal
const CONFIANZA = [
  ['La IA no aprende de tus datos', 'Modelos a través de Amazon Bedrock, en la Unión Europea. Tus procesos no entrenan ningún modelo.'],
  ['Cada empresa, en su espacio', 'Los análisis solo los ven las personas de tu organización a las que des acceso.'],
  ['Tú decides qué contar', 'Sin subir documentos ni conectar sistemas: el análisis parte de lo que respondes.'],
  ['Criterio humano al final', 'Nagare propone; la decisión de qué cambiar es siempre de tu equipo.']
]

function IconoMenu({ abierto }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      {abierto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  )
}

function BotonDemo({ children = 'Solicitar una demo', className = '', onClick }) {
  return (
    <a href={MAILTO_DEMO} className={`ng-btn ng-btn-primary ${className}`.trim()} onClick={onClick}>
      {children}<IconoFlecha />
    </a>
  )
}

// Landing pública de Nagare. Sin sesión: Crear cuenta / Iniciar sesión. Sin llamadas a la IA.
export default function Landing({ sesion = false }) {
  const [tema, setTema] = useNgTheme()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const burgerRef = useRef(null)
  const menuRef = useRef(null)

  // Menú móvil: foco atrapado entre el botón y el menú; Esc lo cierra y devuelve el foco;
  // se cierra solo al pasar a escritorio.
  useEffect(() => {
    if (!menuAbierto) return undefined
    const enfocables = () => [
      burgerRef.current,
      ...(menuRef.current?.querySelectorAll('a[href], button:not([disabled])') || [])
    ].filter(Boolean)

    const alTeclear = (e) => {
      if (e.key === 'Escape') {
        setMenuAbierto(false)
        burgerRef.current?.focus()
        return
      }
      if (e.key !== 'Tab') return
      const lista = enfocables()
      const primero = lista[0]
      const ultimo = lista[lista.length - 1]
      const dentro = lista.includes(document.activeElement)
      if (e.shiftKey && (document.activeElement === primero || !dentro)) {
        e.preventDefault()
        ultimo?.focus()
      } else if (!e.shiftKey && (document.activeElement === ultimo || !dentro)) {
        e.preventDefault()
        primero?.focus()
      }
    }
    const escritorio = window.matchMedia('(min-width: 961px)')
    const alEnsanchar = (e) => e.matches && setMenuAbierto(false)

    enfocables()[1]?.focus()
    document.addEventListener('keydown', alTeclear)
    escritorio.addEventListener('change', alEnsanchar)
    return () => {
      document.removeEventListener('keydown', alTeclear)
      escritorio.removeEventListener('change', alEnsanchar)
    }
  }, [menuAbierto])

  const cerrarMenu = () => setMenuAbierto(false)
  const rutaCuenta = sesion ? '/inicio' : '/crear-cuenta'
  const textoCuenta = sesion ? 'Ir a la aplicación' : 'Crear cuenta'

  return (
    <div className="ng ng-landing" data-ng-theme={tema}>
      <a className="ng-skip" href="#contenido">Saltar al contenido</a>

      {/* ── Cabecera fija ── */}
      <header className={`ng-header ${menuAbierto ? 'is-open' : ''}`}>
        <div className="ng-container ng-header-row">
          <Logo variant={tema} onClick={cerrarMenu} />
          <nav className="ng-nav" aria-label="Principal">
            {NAV.map(n => <a key={n.href} href={n.href}>{n.label}</a>)}
          </nav>
          <div className="ng-header-actions">
            <SelectorTema tema={tema} setTema={setTema} className="ng-only-desktop" />
            {sesion
              ? <Link to="/inicio" className="ng-login ng-only-desktop">Ir a la aplicación</Link>
              : <Link to="/entrar" className="ng-login ng-only-desktop">Iniciar sesión</Link>}
            <BotonDemo className="ng-btn-sm ng-header-demo">Solicitar demo</BotonDemo>
            <button
              type="button"
              ref={burgerRef}
              className="ng-burger"
              aria-expanded={menuAbierto}
              aria-controls="ng-menu"
              aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setMenuAbierto(o => !o)}
            >
              <IconoMenu abierto={menuAbierto} />
            </button>
          </div>
        </div>

        <div id="ng-menu" ref={menuRef} className="ng-menu" hidden={!menuAbierto}>
          <nav aria-label="Menú móvil">
            {NAV.map(n => <a key={n.href} href={n.href} onClick={cerrarMenu}>{n.label}</a>)}
          </nav>
          <div className="ng-menu-theme">
            <span>Tema</span>
            <SelectorTema tema={tema} setTema={setTema} />
          </div>
          <div className="ng-menu-actions">
            {sesion
              ? <Link to="/inicio" className="ng-btn ng-btn-outline" onClick={cerrarMenu}>Ir a la aplicación</Link>
              : <Link to="/entrar" className="ng-btn ng-btn-outline" onClick={cerrarMenu}>Iniciar sesión</Link>}
            <BotonDemo onClick={cerrarMenu}>Solicitar demo</BotonDemo>
          </div>
        </div>
      </header>

      <main id="contenido" tabIndex={-1}>
        {/* ── Portada ── */}
        <section className="ng-hero ng-dark" aria-labelledby="ng-hero-title">
          <div className="ng-hero-beams" aria-hidden="true" />
          <div className="ng-container ng-hero-grid">
            <div className="ng-hero-copy">
              <p className="ng-kicker ng-kicker-mist">The Process Consultant</p>
              <h1 id="ng-hero-title" className="ng-h1">
                Ordena tus procesos antes de <span className="grad">automatizarlos</span>
              </h1>
              <p className="ng-lead">
                Nagare te pregunta como lo haría un consultor, analiza el proceso con IA en el contexto de tu empresa
                y te devuelve el mapa, los atascos y un plan de mejora que tu equipo puede aplicar.
              </p>
              <div className="ng-ctas">
                <BotonDemo />
                <Link to={rutaCuenta} className="ng-link-caps">{textoCuenta}<IconoFlecha /></Link>
              </div>
            </div>
            <div className="ng-hero-art">
              <NagareMark variant="dark" plate={false} showPath weight={74} height={480} className="ng-hero-mark" />
            </div>
          </div>
        </section>

        {/* ── Principio ── */}
        <section className="ng-band" aria-labelledby="ng-principio-title">
          <div className="ng-container ng-principio">
            <h2 id="ng-principio-title" className="ng-display">
              No quieres automatizar <span className="ng-emph">un caos.</span>
            </h2>
            <p>
              La mayoría de los proyectos de automatización fallan antes de empezar: se digitaliza el proceso tal como
              está, con sus esperas, sus pasos repetidos y sus excepciones. Nagare hace primero el trabajo de un
              consultor: entender cómo se trabaja de verdad, dónde se atasca y qué sobra.
            </p>
          </div>
        </section>

        {/* ── Cómo funciona ── */}
        <section id="como-funciona" className="ng-section" aria-labelledby="ng-como-title">
          <div className="ng-container">
            <div className="ng-section-head">
              <div>
                <p className="ng-kicker">Cómo funciona</p>
                <h2 id="ng-como-title" className="ng-h2">Del «así lo hacemos» al plan de mejora</h2>
              </div>
              <p className="ng-section-sub">Cuatro pasos, en el orden en que lo haría un consultor.</p>
            </div>
            <ol className="ng-steps">
              {PASOS.map(([num, titulo, texto]) => (
                <li key={num} className="ng-step">
                  <span className="ng-step-num" aria-hidden="true">{num}</span>
                  <h3 className="ng-h3">{titulo}</h3>
                  <p>{texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── Qué puedes hacer ── */}
        <section id="modos" className="ng-section ng-band" aria-labelledby="ng-modos-title">
          <div className="ng-container">
            <p className="ng-kicker">Qué puedes hacer</p>
            <h2 id="ng-modos-title" className="ng-h2 ng-h2-spaced">Empieza por lo que te preocupa hoy</h2>
            <ModesTabs sesion={sesion} />
          </div>
        </section>

        {/* ── Tu empresa ── */}
        <section id="contexto" className="ng-section" aria-labelledby="ng-contexto-title">
          <div className="ng-container ng-split">
            <div className="ng-split-copy">
              <p className="ng-kicker">Tu empresa</p>
              <h2 id="ng-contexto-title" className="ng-h2">Las respuestas hablan el idioma de tu empresa</h2>
              <p className="ng-body">
                Al dar de alta tu organización, Nagare aprende cómo está montada: áreas, roles, sistemas y circuitos de
                aprobación. Así no recibes consejos genéricos, sino propuestas que encajan con las herramientas que ya usáis.
              </p>
            </div>
            <div className="ng-context-panel">
              {CONTEXTO.map(([grupo, chips]) => (
                <div key={grupo} className="ng-chip-group">
                  <h3 className="ng-chip-label">{grupo}</h3>
                  <ul className="ng-chips">
                    {chips.map(c => <li key={c} className="ng-chip">{c}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Seguridad ── */}
        <section id="confianza" className="ng-section ng-trust ng-dark" aria-labelledby="ng-confianza-title">
          <div className="ng-container">
            <p className="ng-kicker ng-kicker-mist">Seguridad</p>
            <h2 id="ng-confianza-title" className="ng-h2 ng-h2-spaced ng-trust-title">Tus procesos son información sensible. Así la tratamos</h2>
            <ul className="ng-grid ng-trust-grid">
              {CONFIANZA.map(([titulo, texto], i) => (
                <li key={titulo} className={`ng-trust-card ng-trust-card-${i + 1}`}>
                  <h3 className="ng-h3">{titulo}</h3>
                  <p>{texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <FAQ />

        {/* ── Cierre ── */}
        <section className="ng-closing" aria-labelledby="ng-cierre-title">
          <div className="ng-container">
            <div className="ng-closing-card ng-dark">
              <h2 id="ng-cierre-title" className="ng-display ng-closing-title">
                Trae el proceso que más os cuesta. <span className="grad">Te enseñamos dónde se atasca</span>
              </h2>
              <div className="ng-ctas">
                <BotonDemo />
                <Link to={rutaCuenta} className="ng-link-caps">{textoCuenta}<IconoFlecha /></Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ── Pie ── */}
      <footer className="ng-footer ng-dark">
        <div className="ng-container ng-footer-row">
          <span role="img" aria-label="Nagare"><Marca variant="dark" /></span>
          <span>The Process Consultant · Un producto de Aneker</span>
          <span className="ng-footer-end">© 2026 Aneker · <a href={`mailto:${EMAIL_CONTACTO}`}>{EMAIL_CONTACTO}</a></span>
        </div>
      </footer>
    </div>
  )
}
