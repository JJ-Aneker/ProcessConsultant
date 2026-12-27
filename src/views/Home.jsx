import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Tag } from 'antd'
import {
  PlusOutlined, RightOutlined, FileSearchOutlined, ExperimentOutlined, BookOutlined,
  ApartmentOutlined, AimOutlined, RobotOutlined, FileWordOutlined, ArrowRightOutlined, CheckCircleFilled
} from '@ant-design/icons'
import { useYo } from '../hooks/useYo'
import { api, getUsuario } from '../services/api'
import { useCrearExpediente, rutaDe } from './Expedientes'
import { LISTA_HERRAMIENTAS, HERRAMIENTAS } from '../config/herramientas'
import { empresaActiva } from '../config/empresaActiva'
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
  ['Datos', 'Qué proceso, de qué área y qué quieres conseguir'],
  ['Capturar', 'Cómo se hace hoy, paso a paso'],
  ['Diagnosticar', 'Qué falla y por qué'],
  ['Optimizar', 'El proceso futuro, las mejoras y la IA'],
  ['Controlar', 'Checklist para verificar que se cumple'],
  ['Salidas', 'SOP e informe ejecutivo en Word']
]

const BENEFICIOS = [
  { icon: <ApartmentOutlined />, titulo: 'Tu proceso, a la vista', texto: 'El flujo de trabajo por roles, con tiempos, sistemas y los puntos donde se atasca.' },
  { icon: <AimOutlined />, titulo: 'Causas, no síntomas', texto: 'Por qué falla de verdad y qué hacer primero, ordenado por impacto y esfuerzo.' },
  { icon: <RobotOutlined />, titulo: 'IA donde aporta', texto: 'Casos de uso concretos con tus herramientas y el ahorro estimado. Las decisiones siguen siendo de las personas.' },
  { icon: <FileWordOutlined />, titulo: 'Listo para dirección', texto: 'Informe ejecutivo, SOP y checklist en Word con el formato corporativo.' }
]

const ESTADO = { borrador: 'Borrador', en_curso: 'En curso', completado: 'Completado' }
const nf = new Intl.NumberFormat('es-ES')

// Dibujo decorativo: un flujo de trabajo por carriles con una mejora y un caso de IA
function Ilustracion() {
  const carriles = [
    ['Ventas', [['Oferta', 1], ['Revisión', 0]]],
    ['Finanzas', [['Pliego', 2, 'ia']]],
    ['Business Ops', [['Pedido', 3]]]
  ]
  return (
    <div className="home-ilus" aria-hidden="true">
      {carriles.map(([rol, pasos], i) => (
        <div key={rol} className="home-ilus-carril">
          <span className="home-ilus-rol">{rol}</span>
          <div className="home-ilus-pasos" style={{ paddingLeft: `${i * 22}%` }}>
            {pasos.map(([t, c, ia]) => (
              <span key={t} className={`home-ilus-nodo c${c} ${ia ? 'ia' : ''}`}>
                {t}{ia && <RobotOutlined />}
              </span>
            ))}
          </div>
        </div>
      ))}
      <div className="home-ilus-kpis">
        <span><b>−37 %</b> tiempo</span>
        <span><b>3</b> casos de IA</span>
        <span><b>5</b> mejoras rápidas</span>
      </div>
      <span className="home-ilus-nota">Ejemplo ilustrativo</span>
    </div>
  )
}

// Tu empresa: para sus administradores, siempre en Inicio. Mientras falta algo
// (contexto, equipo) se presenta como «Pon en marcha»; después muestra el estado de cada
// parte y sigue llevando a editarla. Se puede plegar, pero no desaparece.
const CLAVE_PLEGADA = (id) => `nagare-tu-empresa-plegada-${id}`
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

function PuestaEnMarcha() {
  const navigate = useNavigate()
  const { empresa, esAdmin } = useYo() || {}
  const [pasos, setPasos] = useState(null)
  const [plegada, setPlegada] = useState(() => !!empresa?.id && localStorage.getItem(CLAVE_PLEGADA(empresa.id)) === '1')

  useEffect(() => {
    if (!esAdmin) return
    let vivo = true
    Promise.all([
      api.contexto().catch(() => null),
      api.configEmpresa().catch(() => null),
      api.miembros().catch(() => null)
    ]).then(([ctx, cfg, miembros]) => {
      if (!vivo || !ctx || !cfg || !miembros) return
      const conContexto = ctx.origen !== 'vacio'
      const admins = miembros.filter(m => m.rol === 'admin').length
      setPasos([
        {
          k: 'config', hecho: cfg.cambiados.length > 0, ruta: '/configuracion',
          titulo: 'Configuración',
          pendiente: 'De quién depende la empresa, qué IA tiene aprobada y las listas de los formularios.',
          estado: cfg.cambiados.length
            ? `${cfg.cambiados.length === 1 ? '1 apartado propio' : `${cfg.cambiados.length} apartados propios`}. Revísala cuando cambie algo.`
            : 'La inicial de la empresa. Ajústala si algo no encaja: listas, IA aprobada, Word.',
          // La configuración inicial es válida: no cuenta como pendiente
          opcional: true
        },
        {
          k: 'contexto', hecho: conContexto, ruta: '/contexto',
          titulo: conContexto ? 'Contexto de la compañía' : 'Escribe el contexto',
          pendiente: 'A qué se dedica, cómo se organiza y con qué sistemas trabaja. Hay una plantilla para empezar.',
          estado: `${ctx.version ? `Versión ${ctx.version}` : 'Archivo del servidor'} · ${plural(ctx.secciones?.length || 0, 'sección', 'secciones')}. Edítalo cuando cambie la empresa.`
        },
        {
          k: 'usuarios', hecho: miembros.length > 1, ruta: '/usuarios',
          titulo: miembros.length > 1 ? 'Usuarios' : 'Invita a tu equipo',
          pendiente: 'Por correo. Elige quién más será administrador.',
          estado: `${plural(miembros.length, 'persona', 'personas')}, ${plural(admins, 'administrador', 'administradores')}. Invita o cambia papeles.`
        }
      ])
    })
    return () => { vivo = false }
  }, [esAdmin])

  if (!esAdmin || !pasos) return null
  const enMarcha = pasos.every(p => p.hecho || p.opcional)
  const hechos = pasos.filter(p => p.hecho).length
  const plegar = (v) => { localStorage.setItem(CLAVE_PLEGADA(empresa.id), v ? '1' : '0'); setPlegada(v) }
  const verPasos = !plegada || !enMarcha

  return (
    <section className="home-marcha" aria-labelledby="home-marcha-titulo">
      <div className="home-marcha-cab">
        <div>
          <h2 id="home-marcha-titulo" className="home-section-title">{enMarcha ? `Tu empresa · ${empresa?.nombre}` : `Pon en marcha ${empresa?.nombre}`}</h2>
          <p className="home-marcha-sub">
            {enMarcha
              ? 'Lo que la IA sabe de la empresa y quién la usa. Mantenlo al día: se aplica a los análisis siguientes.'
              : `${hechos} de ${pasos.length} hechos. Con esto, la IA analiza cada proceso conociendo tu empresa.`}
          </p>
        </div>
        {enMarcha && <Button type="text" size="small" onClick={() => plegar(!plegada)} aria-expanded={!plegada}>{plegada ? 'Mostrar' : 'Plegar'}</Button>}
      </div>
      {verPasos && (
        <ol className="home-marcha-pasos">
          {pasos.map((p, i) => {
            // En marcha, la configuración inicial también vale
            const hecho = p.hecho || (enMarcha && p.opcional)
            return (
            <li key={p.k} className={hecho ? 'is-hecho' : ''}>
              <button type="button" className="home-marcha-paso" onClick={() => navigate(p.ruta)}>
                {hecho ? <CheckCircleFilled className="home-marcha-check" aria-label="Hecho" /> : <span className="home-paso-n">{i + 1}</span>}
                <span className="cell-stack" style={{ flex: 1, textAlign: 'left' }}>
                  <span className="cell-title">{p.titulo}</span>
                  <span className="cell-sub">{hecho ? p.estado : p.pendiente}</span>
                </span>
                <RightOutlined className="home-action-chevron" aria-hidden="true" />
              </button>
            </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const { crear, creando, crearEjemplo, creandoEjemplo } = useCrearExpediente()
  const [recientes, setRecientes] = useState([])
  const [biblioteca, setBiblioteca] = useState([])
  const [estado, setEstado] = useState(null)

  useEffect(() => {
    api.listar().then(setRecientes).catch(() => {})
    api.biblioteca().then(setBiblioteca).catch(() => {})
    api.estado().then(setEstado).catch(() => setEstado({ ok: false }))
  }, [])

  // Cifras de tus análisis completos (estimaciones de la IA)
  const cifras = useMemo(() => {
    const mios = biblioteca.filter(p => p.propio)
    return {
      analisis: mios.length,
      horas: mios.reduce((s, p) => s + (p.horasAnio || 0), 0),
      ia: mios.reduce((s, p) => s + (p.ia?.length || 0), 0),
      publicados: biblioteca.filter(p => !p.propio).length
    }
  }, [biblioteca])

  const nombre = (getUsuario().split('@')[0] || '').replace(/^\w/, c => c.toUpperCase())

  return (
    <div className="home">
      <section className="home-hero" aria-labelledby="home-titulo">
        <div className="home-hero-texto">
          <p className="home-eyebrow">{getGreeting()}{nombre ? `, ${nombre}` : ''} · {getFormattedDate()}</p>
          <h1 id="home-titulo" className="home-hero-titulo">Tus procesos, analizados en una tarde</h1>
          <p className="home-hero-sub">
            Cuenta cómo trabajas hoy. La IA, que conoce cómo funciona {empresaActiva().nombre}, encuentra las causas de los problemas,
            diseña el proceso mejorado, propone dónde usar la IA y te entrega el informe en Word.
          </p>
          <div className="home-hero-cta">
            <Button type="primary" size="large" icon={<PlusOutlined />} onClick={crear} loading={creando}>Nuevo análisis</Button>
            <Button size="large" icon={<ExperimentOutlined />} onClick={crearEjemplo} loading={creandoEjemplo}>Ver un ejemplo</Button>
            <Button size="large" type="text" icon={<BookOutlined />} onClick={() => navigate('/biblioteca')}>Biblioteca de procesos</Button>
          </div>
          {estado && (
            <p className="ia-estado">
              {estado.ok === false ? 'Backend sin conexión' : estado.mock ? 'IA en modo simulado' : estado.credenciales === false ? 'Faltan las credenciales de AWS' : `IA conectada · ${estado.modelo}`}
            </p>
          )}
        </div>
        <Ilustracion />
      </section>

      <PuestaEnMarcha />

      {cifras.analisis > 0 && (
        <section className="home-cifras" aria-label="Tus cifras">
          <div><b>{cifras.analisis}</b><span>análisis completos</span></div>
          <div><b>{cifras.horas ? `${nf.format(cifras.horas)} h` : '—'}</b><span>al año que se pueden liberar (estimado)</span></div>
          <div><b>{cifras.ia}</b><span>casos de uso de IA propuestos</span></div>
          <button type="button" className="home-cifras-link" onClick={() => navigate('/biblioteca')}>
            {cifras.publicados ? `${cifras.publicados} análisis de otras áreas en la biblioteca` : 'Ver el panel de la biblioteca'} <ArrowRightOutlined />
          </button>
        </section>
      )}

      <section aria-labelledby="home-beneficios">
        <h2 id="home-beneficios" className="home-section-title">Qué te llevas</h2>
        <ul className="home-beneficios">
          {BENEFICIOS.map(b => (
            <li key={b.titulo}>
              <span className="home-beneficio-icono" aria-hidden="true">{b.icon}</span>
              <span className="cell-title">{b.titulo}</span>
              <span className="cell-sub">{b.texto}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-como">
        <h2 id="home-como" className="home-section-title">Cómo funciona · 6 pasos, tú apruebas cada uno</h2>
        <ol className="home-camino">
          {PASOS_TEXTO.map(([t, s], i) => (
            <li key={t}>
              <span className="home-paso-n">{i}</span>
              <span className="cell-title">{t}</span>
              <span className="cell-sub">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="home-grid">
        <section className="home-section" aria-labelledby="home-herr">
          <h2 id="home-herr" className="home-section-title">¿Solo necesitas una parte del análisis?</h2>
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
          <h2 id="home-recent" className="home-section-title">Análisis recientes</h2>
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
              <p>Para ver cómo funciona, pulsa «Ver un ejemplo»: abre el proceso «Preparar oferta a cliente» con los formularios ya rellenos.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
