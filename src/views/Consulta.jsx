import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button, Alert, Spin, Tag, Tooltip, App as AntdApp } from 'antd'
import { ArrowLeftOutlined, DownloadOutlined, ReloadOutlined, LockOutlined, EditOutlined, UpOutlined, FileWordOutlined } from '@ant-design/icons'
import ExportarWord from '../components/ExportarWord'
import { api } from '../services/api'
import { HERRAMIENTAS, FORM_BASICO } from '../config/herramientas'
import { faltantes } from '../config/formularios'
import FormRenderer from '../components/FormRenderer'
import { VISTAS } from '../components/resultados/Vistas'
import { Comunes, setIn } from '../components/resultados/comunes'
import { descargarMarkdownConsulta } from '../utils/exportMarkdown'
import '../styles/analizador.css'
import EntradaAsistida from '../components/EntradaAsistida'

// Consulta de una herramienta suelta: un formulario y un resultado
export default function Consulta() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { message, modal } = AntdApp.useApp()

  const [exp, setExp] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(null)
  const [guardado, setGuardado] = useState('ok')
  const [ejecutando, setEjecutando] = useState(false)
  const [error, setError] = useState(null)
  const [formAbierto, setFormAbierto] = useState(null) // null = automático
  const [wordAbierto, setWordAbierto] = useState(false)

  const expRef = useRef(null)
  const timer = useRef(null)
  const formRef = useRef(null)

  useEffect(() => {
    let vivo = true
    setCargando(true)
    api.leer(id)
      .then(e => { if (vivo) { setExp(e); expRef.current = e } })
      .catch(e => vivo && setErrorCarga(e.message))
      .finally(() => vivo && setCargando(false))
    return () => { vivo = false }
  }, [id])

  const guardarYa = useCallback(async () => {
    clearTimeout(timer.current)
    const e = expRef.current
    if (!e) return
    setGuardado('guardando')
    try {
      await api.guardar(e.id, { datos: e.datos, resultados: e.resultados, estado: e.resultados && Object.keys(e.resultados).length ? 'completado' : 'borrador' })
      setGuardado('ok')
    } catch (err) {
      setGuardado('error')
      message.error(`No se pudo guardar: ${err.message}`)
      throw err
    }
  }, [message])

  const actualizar = useCallback((next) => {
    expRef.current = next
    setExp(next)
    setGuardado('pendiente')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => guardarYa().catch(() => {}), 800)
  }, [guardarYa])

  useEffect(() => () => clearTimeout(timer.current), [])

  if (cargando) return <div className="flex-center" style={{ minHeight: 300 }}><Spin size="large" /></div>

  const herramienta = exp && HERRAMIENTAS[exp.tipo]
  if (errorCarga || !exp || !herramienta) {
    return (
      <Alert type="error" showIcon message="No se pudo abrir la consulta" description={errorCarga || 'Esta consulta no corresponde a ninguna herramienta.'}
        action={<Button onClick={() => navigate('/inicio')}>Volver</Button>} />
    )
  }

  const k = herramienta.ia
  const r = exp.resultados?.[k]

  // Si cambian los datos después de generar el resultado, queda desactualizado
  const cambiarDatos = (seccion, datos) => {
    const e = expRef.current
    const res = { ...(e.resultados || {}) }
    if (res[k]?.json && !res[k].desactualizado) res[k] = { ...res[k], desactualizado: true }
    actualizar({ ...e, datos: { ...e.datos, [seccion]: datos }, resultados: res })
  }

  const cambiarResultado = (json) => {
    const e = expRef.current
    actualizar({ ...e, resultados: { ...e.resultados, [k]: { ...e.resultados[k], json } } })
  }

  const cambiarMarcas = (marcas) => {
    const e = expRef.current
    actualizar({ ...e, resultados: { ...e.resultados, [k]: { ...e.resultados[k], marcas } } })
  }

  const analizar = async () => {
    setError(null)
    setEjecutando(true)
    try {
      await guardarYa()
      const res = await api.analizar(id, k)
      expRef.current = res.expediente
      setExp(res.expediente)
      setFormAbierto(false)
      setTimeout(() => document.getElementById('res-consulta')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
      message.success(`Listo en ${(res.uso?.ms / 1000).toFixed(1)} s.`)
    } catch (err) {
      setError(err.code === 'validacion'
        ? `La IA no devolvió una respuesta válida. Vuelve a probar. Detalle: ${err.message}`
        : err.message)
    } finally {
      setEjecutando(false)
    }
  }

  const relanzar = () => {
    if (!r?.json) return analizar()
    modal.confirm({
      title: '¿Volver a generar el resultado?',
      content: 'Se perderán las ediciones que hayas hecho en el resultado.',
      okText: 'Volver a generar',
      cancelText: 'Cancelar',
      onOk: analizar
    })
  }

  const g = exp.datos?.general || {}
  const faltan = [...faltantes(FORM_BASICO, g), ...faltantes(herramienta.form, exp.datos?.modulo)]
  const mostrarForm = formAbierto === null ? !r?.json : formAbierto
  const set = (ruta, v) => cambiarResultado(setIn(r.json, ruta, v))

  const completar = () => {
    setFormAbierto(true)
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  const Vista = VISTAS[k]

  return (
    <div className="expediente">
      <div className="header-main">
        <div style={{ minWidth: 0 }}>
          <button type="button" className="btn-link volver" onClick={() => navigate(`/herramientas/${herramienta.key}`)}>
            <ArrowLeftOutlined /> {herramienta.titulo}
          </button>
          <h1 className="header-title">{g.nombre_proceso || 'Nueva consulta'}</h1>
          <p className="header-subtitle">
            {[g.area_negocio, g.funcion === 'Otra' ? g.funcion_otra : g.funcion, g.pais].filter(Boolean).join(' · ') || herramienta.titulo}
            <span className={`guardado guardado-${guardado}`}>
              {{ ok: 'Guardado', pendiente: 'Cambios sin guardar', guardando: 'Guardando…', error: 'Error al guardar' }[guardado]}
            </span>
          </p>
        </div>
        <div className="header-actions">
          <Button icon={<DownloadOutlined />} onClick={() => descargarMarkdownConsulta(exp, herramienta, FORM_BASICO)}>Exportar Markdown</Button>
          <Button type="primary" icon={<FileWordOutlined />} disabled={!r?.json} onClick={() => setWordAbierto(true)}>Exportar Word</Button>
        </div>
      </div>
      <ExportarWord exp={exp} open={wordAbierto} onClose={() => setWordAbierto(false)} tipoDoc={herramienta.titulo} />

      <div className="paso-cuerpo">
        <div className="paso-intro">
          <h2 className="paso-h2"><span className="consulta-icono">{herramienta.icon}</span> {herramienta.titulo}</h2>
          <p className="paso-desc">{herramienta.descripcion}</p>
        </div>

        {!mostrarForm && (
          <div ref={formRef} className="form-plegado">
            <span>Datos del formulario guardados. Si los cambias, el resultado quedará desactualizado.</span>
            <Button icon={<EditOutlined />} onClick={() => setFormAbierto(true)}>Ver o editar datos</Button>
          </div>
        )}

        {mostrarForm && (
          <div ref={formRef} className="form-card">
            {r?.json && (
              <div className="form-plegar">
                <Button type="link" icon={<UpOutlined />} onClick={() => setFormAbierto(false)}>Ocultar formulario</Button>
              </div>
            )}
            <Alert type="info" showIcon className="aviso-datos"
              message="No incluyas datos personales de clientes ni de empleados, ni información confidencial que no deba salir del área. Usa roles, no nombres." />
            <h3 className="form-seccion">Proceso</h3>
            <FormRenderer form={FORM_BASICO} datos={g} onChange={d => cambiarDatos('general', d)} disabled={ejecutando} />
            <h3 className="form-seccion">Detalle</h3>
            {herramienta.key === 'documentar' && (
              <EntradaAsistida expId={id} datos={exp.datos?.modulo || {}} onAplicar={d => cambiarDatos('modulo', d)} disabled={ejecutando} />
            )}
            <FormRenderer form={herramienta.form} datos={exp.datos?.modulo || {}} onChange={d => cambiarDatos('modulo', d)} disabled={ejecutando} />
          </div>
        )}

        <div className="resultado">
          <div className="accion-barra">
            <Tooltip title={faltan.length ? `Faltan: ${faltan.join(' · ')}` : null}>
              <Button type="primary" icon={r?.json ? <ReloadOutlined /> : herramienta.icon}
                onClick={relanzar} disabled={ejecutando || faltan.length > 0} loading={ejecutando}>
                {r?.json ? 'Volver a generar' : herramienta.boton}
              </Button>
            </Tooltip>
            {faltan.length > 0 && !ejecutando && <span className="accion-motivo"><LockOutlined /> Faltan campos obligatorios: {faltan.join(' · ')}</span>}
          </div>

          {ejecutando && (
            <div className="ia-trabajando"><Spin /> <span>La IA está trabajando. Puede tardar hasta un minuto.</span></div>
          )}

          {error && <Alert type="error" showIcon message="No se pudo completar" description={error} closable onClose={() => setError(null)} />}

          {r?.json && (
            <div id="res-consulta" className={`resultado-card ${r.desactualizado ? 'desactualizado' : ''}`}>
              <div className="resultado-head">
                <div>
                  <h2 className="resultado-titulo">Resultado</h2>
                  <div className="resultado-meta">
                    Generado el {new Date(r.fecha).toLocaleString('es-ES')}
                    {r.desactualizado && <Tag color="orange">Desactualizado</Tag>}
                    <span className="resultado-ayuda">Haz clic en el lápiz para corregir cualquier texto.</span>
                  </div>
                </div>
              </div>
              {r.desactualizado && (
                <Alert type="warning" showIcon style={{ marginBottom: 16 }}
                  message="Has cambiado los datos después de generar este resultado"
                  description="Vuelve a generarlo para que tenga en cuenta los cambios." />
              )}
              <Comunes json={r.json} set={set} readOnly={ejecutando} onCompletar={completar} />
              <Vista json={r.json} set={set} readOnly={ejecutando} marcas={r.marcas} onMarcas={cambiarMarcas} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
