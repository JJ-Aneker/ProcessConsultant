import { useRef, useState } from 'react'
import { HERO_MODOS, HERO_PROCESO, BADGE_SR } from './data/heroDemo'

const tono = (badge) => {
  if (badge === '!') return 'alert'
  if (badge === '?') return 'doubt'
  if (badge === '✓') return 'ok'
  return 'num'
}

// Ejemplo interactivo del hero: cuatro pestañas accesibles (flechas, Inicio y Fin).
export default function HeroDemo() {
  const [activo, setActivo] = useState(HERO_MODOS[0].id)
  const tabsRef = useRef([])
  const modo = HERO_MODOS.find(m => m.id === activo)

  const alTeclear = (e, i) => {
    let siguiente = null
    if (e.key === 'ArrowRight') siguiente = (i + 1) % HERO_MODOS.length
    else if (e.key === 'ArrowLeft') siguiente = (i - 1 + HERO_MODOS.length) % HERO_MODOS.length
    else if (e.key === 'Home') siguiente = 0
    else if (e.key === 'End') siguiente = HERO_MODOS.length - 1
    if (siguiente === null) return
    e.preventDefault()
    setActivo(HERO_MODOS[siguiente].id)
    tabsRef.current[siguiente]?.focus()
  }

  return (
    <div className="ng-demo">
      <div className="ng-demo-head">
        <div>
          <p className="ng-demo-kicker">Proceso de ejemplo</p>
          <p className="ng-demo-title">{HERO_PROCESO}</p>
        </div>
        <span className="ng-demo-tag">Ejemplo ilustrativo</span>
      </div>

      <div className="ng-demo-tabs" role="tablist" aria-label="Qué quieres hacer">
        {HERO_MODOS.map((m, i) => {
          const sel = m.id === activo
          return (
            <button
              key={m.id}
              ref={el => { tabsRef.current[i] = el }}
              type="button"
              role="tab"
              id={`ng-tab-${m.id}`}
              aria-selected={sel}
              aria-controls={`ng-panel-${m.id}`}
              tabIndex={sel ? 0 : -1}
              className={`ng-demo-tab ${sel ? 'is-active' : ''}`}
              onClick={() => setActivo(m.id)}
              onKeyDown={e => alTeclear(e, i)}
            >
              {m.tab}
            </button>
          )
        })}
      </div>

      <div
        className="ng-demo-panel"
        role="tabpanel"
        id={`ng-panel-${modo.id}`}
        aria-labelledby={`ng-tab-${modo.id}`}
        tabIndex={0}
      >
        <p className="ng-demo-ask">{modo.ask}</p>
        <p className="ng-demo-intro">{modo.intro}</p>
        <ul className="ng-demo-list">
          {modo.items.map(([badge, titulo, nota]) => (
            <li key={titulo} className="ng-demo-row">
              <span className={`ng-badge ng-badge-${tono(badge)}`} aria-hidden="true">{badge}</span>
              <span className="ng-demo-row-text">
                {BADGE_SR[badge]
                  ? <span className="ng-sr">{BADGE_SR[badge]} </span>
                  : <span className="ng-sr">Paso {badge}: </span>}
                <span className="ng-demo-row-title">{titulo}</span>
                <span className="ng-demo-row-note">{nota}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="ng-demo-foot">{modo.foot}</p>
      </div>
    </div>
  )
}
