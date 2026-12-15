import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Tag } from 'antd'
import { PlusOutlined, RightOutlined, FileSearchOutlined, ExperimentOutlined } from '@ant-design/icons'
import { api, getUsuario } from '../services/api'
import { useCrearExpediente, rutaDe } from './Expedientes'
import { LISTA_HERRAMIENTAS, HERRAMIENTAS } from '../config/herramientas'
import '../styles/home.css'

const getGreeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Buenos días'
  if (hour < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

const getFormattedDate = () => {
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  const now = new Date()
  return `${days[now.getDay()]} ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`
}

const PASOS_TEXTO = [
  ['Datos del análisis', 'Qué proceso, de qué área y qué quieres conseguir'],
  ['Capturar proceso', 'Cómo se hace hoy, paso a paso'],
  ['Diagnosticar', 'Qué falla y por qué'],
  ['Optimizar', 'El proceso futuro y las mejoras'],
  ['Controlar', 'Checklist para verificar que se cumple'],
  ['Salidas', 'SOP e informe ejecutivo']
]

const ESTADO = { borrador: 'Borrador', en_curso: 'En curso', completado: 'Completado' }

export default function Home() {
  const navigate = useNavigate()
  const { crear, creando, crearEjemplo, creandoEjemplo } = useCrearExpediente()
  const [recientes, setRecientes] = useState([])
  const [estado, setEstado] = useState(null)

  useEffect(() => {
    api.listar().then(setRecientes).catch(() => {})
    api.estado().then(setEstado).catch(() => setEstado({ ok: false }))
  }, [])

  const nombre = (getUsuario().split('@')[0] || '').replace(/^\w/, c => c.toUpperCase())

  return (
    <div className="home">
      <div className="header-main">
        <div>
          <h1 className="header-title">{getGreeting()}{nombre ? `, ${nombre}` : ''}</h1>
          <p className="header-subtitle">
            {getFormattedDate()} · Analizador de procesos Canon Iberia
            {estado && (
              <span className="ia-estado">
                {estado.ok === false ? ' · Backend sin conexión' : estado.mock ? ' · IA en modo simulado' : estado.credenciales === false ? ' · Faltan las credenciales de AWS' : ` · IA: ${estado.modelo}`}
              </span>
            )}
          </p>
        </div>
        <div className="header-actions" style={{ display: 'flex', gap: 8 }}>
          <Button icon={<ExperimentOutlined />} onClick={crearEjemplo} loading={creandoEjemplo}>Crear ejemplo</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={crear} loading={creando}>Nuevo análisis</Button>
        </div>
      </div>

      <div className="home-grid">
        <section className="home-section" aria-labelledby="home-como">
          <h2 id="home-como" className="home-section-title">Análisis completo · 6 pasos</h2>
          <ol className="home-pasos">
            {PASOS_TEXTO.map(([t, s], i) => (
              <li key={t}>
                <span className="home-paso-n">{i}</span>
                <span className="cell-stack">
                  <span className="cell-title">{t}</span>
                  <span className="cell-sub">{s}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="home-section" aria-labelledby="home-herr">
          <h2 id="home-herr" className="home-section-title">Módulos de análisis</h2>
          <p className="cell-sub" style={{ margin: '0 0 8px' }}>Cada módulo cubre una parte del análisis, con su propio formulario.</p>
          <ul className="home-actions">
            {LISTA_HERRAMIENTAS.map(h => (
              <li key={h.key}>
                <button type="button" className="home-action" onClick={() => navigate(`/herramientas/${h.key}`)}>
                  <span className="home-action-icon" aria-hidden="true">{h.icon}</span>
                  <span className="cell-stack" style={{ flex: 1, textAlign: 'left' }}>
                    <span className="cell-title">{h.titulo}</span>
                    <span className="cell-sub">{h.descripcion}</span>
                  </span>
                  <RightOutlined className="home-action-chevron" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="home-section" aria-labelledby="home-recent">
          <div className="home-section-head">
            <h2 id="home-recent" className="home-section-title">Análisis recientes</h2>

          </div>
          {recientes.length > 0 ? (
            <ul className="home-actions">
              {recientes.slice(0, 6).map(r => (
                <li key={r.id}>
                  <button type="button" className="home-action" onClick={() => navigate(rutaDe(r), { state: { tipo: r.tipo } })}>
                    <span className="home-action-icon" aria-hidden="true">{HERRAMIENTAS[r.tipo]?.icon || <FileSearchOutlined />}</span>
                    <span className="cell-stack" style={{ flex: 1, textAlign: 'left' }}>
                      <span className="cell-title">{r.nombre}</span>
                      <span className="cell-sub">{[HERRAMIENTAS[r.tipo]?.corto || 'Análisis completo', r.area, r.funcion].filter(Boolean).join(' · ')}</span>
                    </span>
                    <Tag>{ESTADO[r.estado] || r.estado}</Tag>
                    <RightOutlined className="home-action-chevron" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="home-empty">
              <p>Todavía no has analizado ningún proceso.</p>
              <p>Para ver cómo funciona, pulsa «Crear ejemplo»: abre el proceso «Preparar oferta a cliente» con los formularios ya rellenos.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
