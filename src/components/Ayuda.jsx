// Ayuda contextual: botón «?» fijo en todas las pantallas que abre un panel con la ayuda
// de la pantalla (o del paso) en la que está el usuario. También se abre con F1.
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, Collapse, Drawer, Tooltip } from 'antd'
import { QuestionOutlined, ReadOutlined } from '@ant-design/icons'
import { TEMAS, GENERALES, temaDeRuta } from '../config/ayuda'

// Contenido de un tema (lo usan el panel y el manual)
export function TemaAyuda({ tema, nivel = 3 }) {
  const H = `h${nivel}`
  return (
    <div className="ayuda-tema">
      {tema.resumen && <p className="ayuda-resumen">{tema.resumen}</p>}
      {tema.bloques.map(b => (
        <div key={b.titulo} className="ayuda-bloque">
          <H className="ayuda-bloque-titulo">{b.titulo}</H>
          <ul>
            {b.puntos.map((p, i) => <li key={i}>{p}</li>)}
          </ul>
        </div>
      ))}
    </div>
  )
}

export default function BotonAyuda() {
  const location = useLocation()
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState(false)

  // F1 abre o cierra la ayuda
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F1') { e.preventDefault(); setAbierto(a => !a) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Al cambiar de pantalla se cierra
  useEffect(() => { setAbierto(false) }, [location.pathname])

  if (location.pathname.startsWith('/ayuda')) return null

  const clave = temaDeRuta(location.pathname, location.search)
  const tema = TEMAS[clave] || GENERALES[clave]
  const otros = Object.entries(GENERALES).filter(([k]) => k !== clave)

  return (
    <>
      <Tooltip title="Ayuda de esta pantalla (F1)" placement="left">
        <Button
          className="ayuda-boton"
          shape="circle"
          size="large"
          type="primary"
          icon={<QuestionOutlined />}
          aria-label="Ayuda de esta pantalla"
          onClick={() => setAbierto(true)}
        />
      </Tooltip>

      <Drawer
        open={abierto}
        onClose={() => setAbierto(false)}
        width={440}
        className="ayuda-drawer"
        title={<span className="ayuda-drawer-titulo"><span className="ayuda-eyebrow">Ayuda</span>{tema.titulo}</span>}
        footer={
          <Button block icon={<ReadOutlined />} onClick={() => { setAbierto(false); navigate(`/ayuda#${clave}`) }}>
            Abrir el manual completo
          </Button>
        }
      >
        <TemaAyuda tema={tema} />
        <h3 className="ayuda-otros">Más ayuda</h3>
        <Collapse
          size="small"
          items={otros.map(([k, t]) => ({ key: k, label: t.titulo, children: <TemaAyuda tema={t} nivel={4} /> }))}
        />
      </Drawer>
    </>
  )
}
