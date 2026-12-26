import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MODES } from './data/modes'
import { IconoFlecha } from './Marca'

// En móvil las pestañas pasan a una fila horizontal con scroll
const MQ_MOVIL = '(max-width: 760px)'

function useOrientacion() {
  const [horizontal, setHorizontal] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(MQ_MOVIL).matches : false
  )
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const mq = window.matchMedia(MQ_MOVIL)
    const alCambiar = (e) => setHorizontal(e.matches)
    mq.addEventListener('change', alCambiar)
    return () => mq.removeEventListener('change', alCambiar)
  }, [])
  return horizontal ? 'horizontal' : 'vertical'
}

// Pestañas de los modos de análisis: patrón ARIA tabs con activación automática.
// Flechas arriba/abajo (o izquierda/derecha en móvil), Inicio y Fin.
//
// Movimiento: al cambiar con el ratón o el dedo, el panel se vuelve a montar (key) y entra
// con la animación .is-entering. Con el teclado el cambio es inmediato: las acciones de
// teclado no se animan. En la carga inicial tampoco hay animación.
export default function ModesTabs({ sesion = false }) {
  const [activo, setActivo] = useState(0)
  const [via, setVia] = useState(null) // null (carga) | 'puntero' | 'teclado'
  const tabsRef = useRef([])
  const orientacion = useOrientacion()

  const elegir = (i) => {
    setVia('puntero')
    setActivo(i)
  }

  const ir = (i) => {
    const n = (i + MODES.length) % MODES.length
    setVia('teclado')
    setActivo(n)
    const tab = tabsRef.current[n]
    tab?.focus()
    tab?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  const alTeclear = (e) => {
    const atras = orientacion === 'vertical' ? 'ArrowUp' : 'ArrowLeft'
    const delante = orientacion === 'vertical' ? 'ArrowDown' : 'ArrowRight'
    const acciones = { [atras]: activo - 1, [delante]: activo + 1, Home: 0, End: MODES.length - 1 }
    if (!(e.key in acciones)) return
    e.preventDefault()
    ir(acciones[e.key])
  }

  const modo = MODES[activo]

  return (
    <div className="ng-modes">
      <div
        role="tablist"
        aria-label="Modos de análisis"
        aria-orientation={orientacion}
        className="ng-modes-tabs"
        data-teclado={via === 'teclado' ? '' : undefined}
        onKeyDown={alTeclear}
      >
        {MODES.map((m, i) => (
          <button
            key={m.id}
            ref={el => { tabsRef.current[i] = el }}
            type="button"
            role="tab"
            id={`ng-tab-${m.id}`}
            aria-selected={i === activo}
            aria-controls="ng-modo-panel"
            tabIndex={i === activo ? 0 : -1}
            className={`ng-modes-tab ${i === activo ? 'is-active' : ''}`}
            onClick={() => elegir(i)}
          >
            <span className="ng-modes-dot" aria-hidden="true" />
            {m.label}
          </button>
        ))}
      </div>

      <div
        key={modo.id}
        role="tabpanel"
        id="ng-modo-panel"
        aria-labelledby={`ng-tab-${modo.id}`}
        tabIndex={0}
        className={`ng-modes-panel ng-dark ${via === 'puntero' ? 'is-entering' : ''}`}
      >
        <h3 className="ng-modes-title">{modo.title}</h3>
        <p className="ng-modes-text">{modo.text}</p>
        <ol className="ng-modes-list">
          {modo.items.map(([marca, titulo, nota], i) => (
            <li key={titulo} className="ng-modes-item" style={{ '--i': i }}>
              <span className="ng-modes-badge" aria-hidden="true">{marca}</span>
              <span>
                <span className="ng-modes-item-title">{titulo}</span>
                <span className="ng-modes-item-note">{nota}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="ng-modes-out">{modo.out}</p>
        <Link to={sesion ? modo.ruta : '/solicitar-acceso'} className="ng-link-caps ng-modes-cta">
          {sesion ? 'Abrir el formulario' : 'Solicitar acceso para probarlo'}
          <span className="ng-sr">: {modo.title}</span>
          <IconoFlecha />
        </Link>
      </div>
    </div>
  )
}
