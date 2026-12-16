// Manual de uso: todos los temas de ayuda en una página, con índice lateral.
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Anchor } from 'antd'
import { MANUAL } from '../config/ayuda'
import { TemaAyuda } from '../components/Ayuda'

const contenedor = () => document.querySelector('.app-panel') || window

export default function Manual() {
  const { hash } = useLocation()

  // Llega desde el panel de ayuda con #tema: ir a esa sección
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 50)
  }, [hash])

  return (
    <div className="manual">
      <div className="header-main">
        <div>
          <h1 className="header-title">Manual de uso</h1>
          <p className="header-subtitle">
            Cómo funciona el Analizador de procesos, pantalla a pantalla. En cualquier pantalla, el botón «?» de abajo a la derecha (o la tecla F1) abre la ayuda de lo que estás viendo.
          </p>
        </div>
      </div>

      <div className="manual-cuerpo">
        <div className="manual-contenido">
          {MANUAL.map(({ id, tema }) => (
            <section key={id} id={id} className="manual-seccion">
              <h2 className="manual-h2">{tema.titulo}</h2>
              <TemaAyuda tema={tema} />
            </section>
          ))}
        </div>
        <nav className="manual-indice" aria-label="Índice del manual">
          <Anchor
            getContainer={contenedor}
            targetOffset={16}
            items={MANUAL.map(({ id, tema }) => ({ key: id, href: `#${id}`, title: tema.titulo }))}
          />
        </nav>
      </div>
    </div>
  )
}
