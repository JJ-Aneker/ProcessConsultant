import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import HeroDemo from './HeroDemo'
import FAQ from './FAQ'
import { Logo, LogoSimbolo, LogoPalabra, SelectorTema, useNgTheme, EMAIL_CONTACTO, MAILTO_DEMO } from './Marca'
import '../../styles/nagare-tokens.css'
import '../../styles/landing.css'

const NAV = [
  { href: '#como-funciona', label: 'Cómo funciona' },
  { href: '#modos', label: 'Qué puedes hacer' },
  { href: '#contexto', label: 'Tu empresa' },
  { href: '#confianza', label: 'Seguridad' },
  { href: '#faq', label: 'Preguntas' }
]

const PASOS = [
  ['01', 'Lo cuentas', 'Un formulario guiado te hace las preguntas de un consultor: quién hace cada paso, con qué sistema, cuánto se espera y qué suele fallar.'],
  ['02', 'Nagare pone el contexto', 'Cruza tus respuestas con cómo está organizada tu empresa: áreas, roles, herramientas y circuitos de aprobación.'],
  ['03', 'La IA lo analiza', 'Detecta esperas, pasos repetidos, dobles entradas, controles que faltan y decisiones sin dueño.'],
  ['04', 'Recibes el plan', 'Mapa del proceso, problemas priorizados, propuesta de mejora y checklist de control, listos para compartir.']
]

// ruta: formulario de la app al que lleva la tarjeta si hay sesión
const MODOS = [
  { titulo: 'Análisis completo', texto: 'El proceso de principio a fin: cómo es hoy, qué falla y cómo debería ser.', salida: 'Informe completo', ruta: '/expedientes', destacado: true },
  { titulo: 'Documentar un proceso', texto: 'Pasos, responsables y sistemas, en un formato que cualquiera entiende.', salida: 'Mapa del proceso', ruta: '/herramientas/documentar' },
  { titulo: 'Analizar un problema', texto: 'Describe el síntoma y obtén las causas probables y cómo comprobarlas.', salida: 'Causas priorizadas', ruta: '/herramientas/diagnostico' },
  { titulo: 'Optimizar un proceso', texto: 'Propuesta de proceso mejorado, por fases y con el esfuerzo de cada cambio.', salida: 'Plan de mejora', ruta: '/herramientas/optimizar' },
  { titulo: 'Checklist de control', texto: 'Los puntos de control que debe cumplir el proceso, para revisarlo o auditarlo.', salida: 'Checklist exportable', ruta: '/herramientas/control' }
]

const CONTEXTO = [
  ['Áreas y roles', ['Ventas', 'Administración de ventas', 'Operaciones', 'Finanzas', 'Compras']],
  ['Sistemas', ['CRM', 'Configurador de precios', 'ERP', 'Gestor documental y de flujos']],
  ['Reglas de la casa', ['Quién aprueba qué', 'Plazos internos', 'Controles obligatorios']]
]

const CONFIANZA = [
  ['La IA no aprende de tus datos', 'Nagare usa modelos a través de Amazon Bedrock, en la Unión Europea. Tus procesos no se usan para entrenar ningún modelo.'],
  ['Cada empresa, en su espacio', 'Los análisis solo los ven las personas de tu organización a las que des acceso.'],
  ['Tú decides qué contar', 'No hace falta subir documentos ni conectar sistemas: el análisis parte de lo que respondes en el formulario.'],
  ['Criterio humano al final', 'Nagare propone; la decisión de qué cambiar es siempre de tu equipo.']
]

function IconoMenu({ abierto }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      {abierto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  )
}

// Landing pública de Nagare. Sin sesión: Crear cuenta / Iniciar sesión. Sin llamadas a la IA.
export default function Landing({ sesion = false }) {
  const [tema, setTema] = useNgTheme()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const burgerRef = useRef(null)
  const menuRef = useRef(null)

  // Menú móvil: Esc lo cierra y devuelve el foco; foco atrapado; se cierra al pasar a escritorio
  useEffect(() => {
    if (!menuAbierto) return undefined
    const enfocables = menuRef.current?.querySelectorAll('a[href], button:not([disabled])')
    const primero = enfocables?.[0]
    const ultimo = enfocables?.[enfocables.length - 1]

    const alTeclear = (e) => {
      if (e.key === 'Escape') {
        setMenuAbierto(false)
        burgerRef.current?.focus()
        return
      }
      if (e.key !== 'Tab') return
      if (e.shiftKey && (document.activeElement === primero || document.activeElement === burgerRef.current)) {
        e.preventDefault()
        ultimo?.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primero?.focus()
      }
    }
    const escritorio = window.matchMedia('(min-width: 961px)')
    const alEnsanchar = (e) => e.matches && setMenuAbierto(false)

    primero?.focus()
    window.addEventListener('keydown', alTeclear)
    escritorio.addEventListener('change', alEnsanchar)
    return () => {
      window.removeEventListener('keydown', alTeclear)
      escritorio.removeEventListener('change', alEnsanchar)
    }
  }, [menuAbierto])

  const cerrarMenu = () => setMenuAbierto(false)
  const destinoModo = (ruta) => (sesion ? ruta : '/crear-cuenta')

  return (
    <div className="ng ng-landing" data-ng-theme={tema}>
      <a className="ng-skip" href="#contenido">Saltar al contenido</a>

      {/* ── Cabecera ── */}
      <header className={`ng-header ${menuAbierto ? 'is-open' : ''}`}>
        <div className="ng-container ng-header-row">
          <Logo />
          <nav className="ng-nav" aria-label="Principal">
            {NAV.map(n => <a key={n.href} href={n.href}>{n.label}</a>)}
          </nav>
          <div className="ng-header-actions">
            <SelectorTema tema={tema} setTema={setTema} className="ng-only-desktop" />
            {sesion ? (
              <Link to="/inicio" className="ng-btn ng-btn-primary ng-btn-sm ng-only-desktop">Ir a la aplicación</Link>
            ) : (
              <>
                <Link to="/entrar" className="ng-login ng-only-desktop">Iniciar sesión</Link>
                <Link to="/crear-cuenta" className="ng-btn ng-btn-primary ng-btn-sm ng-only-desktop">Crear cuenta</Link>
              </>
            )}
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
            {sesion ? (
              <Link to="/inicio" className="ng-btn ng-btn-primary" onClick={cerrarMenu}>Ir a la aplicación</Link>
            ) : (
              <>
                <Link to="/entrar" className="ng-btn ng-btn-outline" onClick={cerrarMenu}>Iniciar sesión</Link>
                <Link to="/crear-cuenta" className="ng-btn ng-btn-primary" onClick={cerrarMenu}>Crear cuenta</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="contenido" tabIndex={-1}>
        {/* ── Hero ── */}
        <section className="ng-hero" aria-labelledby="ng-hero-title">
          <div className="ng-container ng-hero-grid">
            <div className="ng-hero-copy">
              <p className="ng-label">The Process Consultant</p>
              <h1 id="ng-hero-title" className="ng-h1">Ordena tus procesos antes de automatizarlos.</h1>
              <p className="ng-lead">
                Nagare te pregunta como lo haría un consultor, analiza el proceso con IA en el contexto de tu empresa
                y te devuelve el mapa, los atascos y un plan de mejora que tu equipo puede aplicar.
              </p>
              <div className="ng-ctas">
                <a href={MAILTO_DEMO} className="ng-btn ng-btn-primary">Solicitar una demo</a>
                <Link to={sesion ? '/inicio' : '/crear-cuenta'} className="ng-btn ng-btn-mist">
                  {sesion ? 'Ir a la aplicación' : 'Crear cuenta'}
                </Link>
              </div>
              <p className="ng-note">Sin instalaciones. Empieza por un proceso y verás el resultado en minutos.</p>
            </div>
            <HeroDemo />
          </div>
        </section>

        {/* ── Principio ── */}
        <section className="ng-band-ink" aria-labelledby="ng-principio-title">
          <div className="ng-container ng-principio">
            <h2 id="ng-principio-title" className="ng-h2">No quieres automatizar un caos.</h2>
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
            <h2 id="ng-como-title" className="ng-h2">Del «así lo hacemos» al plan de mejora.</h2>
            <p className="ng-section-sub">Cuatro pasos, en el orden en que lo haría un consultor.</p>
            <ol className="ng-grid ng-steps">
              {PASOS.map(([num, titulo, texto]) => (
                <li key={num} className="ng-card ng-step">
                  <span className="ng-step-num" aria-hidden="true">{num}</span>
                  <h3 className="ng-h3">{titulo}</h3>
                  <p>{texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── Modos ── */}
        <section id="modos" className="ng-section ng-section-tight" aria-labelledby="ng-modos-title">
          <div className="ng-container">
            <h2 id="ng-modos-title" className="ng-h2">Empieza por lo que te preocupa hoy.</h2>
            <p className="ng-section-sub">
              El análisis completo recorre el proceso de principio a fin. Si solo necesitas una parte, cada modo tiene
              su propio formulario guiado.
            </p>
            <ul className="ng-grid ng-modes">
              {MODOS.map(m => (
                <li key={m.titulo}>
                  <Link to={destinoModo(m.ruta)} className={`ng-card ng-mode ${m.destacado ? 'is-featured' : ''}`}>
                    <h3 className="ng-h3">{m.titulo}</h3>
                    <p>{m.texto}</p>
                    <span className="ng-mode-out"><span aria-hidden="true">→ </span>{m.salida}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Contexto de empresa ── */}
        <section id="contexto" className="ng-section ng-band-sand" aria-labelledby="ng-contexto-title">
          <div className="ng-container ng-split">
            <div>
              <h2 id="ng-contexto-title" className="ng-h2">Las respuestas hablan el idioma de tu empresa.</h2>
              <p className="ng-body">
                Al dar de alta tu organización, Nagare aprende cómo está montada: áreas, roles, sistemas y circuitos de
                aprobación. Así no recibes consejos genéricos, sino propuestas que encajan con las herramientas que ya usáis.
              </p>
              <p className="ng-body ng-body-strong">
                Una recomendación nunca dirá «usa un CRM»: dirá en qué paso de vuestro CRM se pierde el tiempo.
              </p>
            </div>
            <div className="ng-card ng-context-panel">
              <p className="ng-context-title">Contexto de tu organización</p>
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
        <section id="confianza" className="ng-section" aria-labelledby="ng-confianza-title">
          <div className="ng-container">
            <h2 id="ng-confianza-title" className="ng-h2">Tus procesos son información sensible. Así la tratamos.</h2>
            <dl className="ng-grid ng-trust">
              {CONFIANZA.map(([titulo, texto]) => (
                <div key={titulo} className="ng-trust-item">
                  <dt>{titulo}</dt>
                  <dd>{texto}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <FAQ />

        {/* ── Cierre ── */}
        <section className="ng-closing" aria-labelledby="ng-cierre-title">
          <div className="ng-container ng-closing-inner">
            <h2 id="ng-cierre-title" className="ng-h2">Trae el proceso que más os cuesta. Te enseñamos dónde se atasca.</h2>
            <div className="ng-ctas ng-ctas-center">
              <a href={MAILTO_DEMO} className="ng-btn ng-btn-mist">Solicitar una demo</a>
              <Link to={sesion ? '/inicio' : '/crear-cuenta'} className="ng-btn ng-btn-white">
                {sesion ? 'Ir a la aplicación' : 'Crear cuenta'}
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ── Pie ── */}
      <footer className="ng-footer">
        <div className="ng-container ng-footer-row">
          <span className="ng-footer-brand" role="img" aria-label="Nagare">
            <LogoSimbolo height={32} />
            <LogoPalabra height={18} />
          </span>
          <span>The Process Consultant · Un producto de Aneker</span>
          <span>© 2026 Aneker · <a href={`mailto:${EMAIL_CONTACTO}`}>{EMAIL_CONTACTO}</a></span>
        </div>
      </footer>
    </div>
  )
}
