import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { Button, Alert, Spin, Tag, Tooltip, Switch, App as AntdApp } from 'antd'
import {
  ArrowLeftOutlined, DownloadOutlined, ThunderboltOutlined, CheckOutlined,
  ReloadOutlined, ArrowRightOutlined, LockOutlined, EditOutlined, UpOutlined, FileWordOutlined,
  CopyOutlined, TeamOutlined
} from '@ant-design/icons'
import EntradaAsistida from '../components/EntradaAsistida'
import ExportarWord from '../components/ExportarWord'
import { api } from '../services/api'
import { PASOS, REQUISITOS, ORDEN_IA, NOMBRE_IA, BOTON_IA, estadoPaso } from '../config/pasos'
import { faltantes } from '../config/formularios'
import FormRenderer from '../components/FormRenderer'
import { VISTAS } from '../components/resultados/Vistas'
import { Comunes, setIn } from '../components/resultados/comunes'
import { descargarMarkdown } from '../utils/exportMarkdown'
import '../styles/analizador.css'

const INICIO_SECCION = { general: 0, captura: 0, diagnostico: 1, optimizacion: 2 }
const ESTADO_LABEL = { pendiente: 'Pendiente', hecho: 'Sin aprobar', aprobado: 'Aprobado', desactualizado: 'Desactualizado' }

function marcarDesde(resultados, desde) {
  const r = { ...(resultados || {}) }
  ORDEN_IA.slice(desde).forEach(k => {
    if (r[k]?.json && !r[k].desactualizado) r[k] = { ...r[k], desactualizado: true }
  })
  return r
}

function calcularEstado(exp) {
  const r = exp.resultados || {}
  if (['control', 'sop', 'informe'].every(k => r[k]?.aprobado && !r[k]?.desactualizado)) return 'completado'
  if (Object.keys(r).length) return 'en_curso'
  return exp.estado || 'borrador'
}

function BarraPasos({ exp, actual, onIr }) {
  return (
    <nav className="pasos-barra" aria-label="Pasos del análisis">
      {PASOS.map(p => {
        const est = estadoPaso(p, exp, faltantes)
        return (
          <button
            key={p.key}
            type="button"
            className={`paso-chip est-${est} ${actual === p.n ? 'activo' : ''}`}
            onClick={() => onIr(p.n)}
            aria-current={actual === p.n ? 'step' : undefined}
          >
            <span className="paso-num">{est === 'aprobado' ? <CheckOutlined /> : p.n}</span>
            <span className="paso-txt">
              <span className="paso-titulo">{p.corto}</span>
              <span className="paso-estado">{ESTADO_LABEL[est]}</span>
            </span>
          </button>
        )
      })}
    </nav>
  )
}

export default function Expediente() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const { message, modal } = AntdApp.useApp()

  const [exp, setExp] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(null)
  const [guardado, setGuardado] = useState('ok') // ok | pendiente | guardando | error
  const [ejecutando, setEjecutando] = useState(null)
  const [errores, setErrores] = useState({})
  const [formAbierto, setFormAbierto] = useState({})
  const [wordAbierto, setWordAbierto] = useState(false)
  const [publicando, setPublicando] = useState(false)
  const [duplicando, setDuplicando] = useState(false)

  const expRef = useRef(null)
  const timer = useRef(null)
  const formRef = useRef(null)
  const cola = useRef(Promise.resolve())
  const guardarRef = useRef(null)

  const paso = Math.min(5, Math.max(0, Number(params.get('paso') ?? 0) || 0))
  const pasoDef = PASOS[paso]
  const irA = (n) => {
    // Se conserva el estado de navegación (p. ej. si se llegó desde la biblioteca)
    setParams({ paso: String(n) }, { state: location.state })
    document.querySelector('.app-panel')?.scrollTo({ top: 0 })
  }

  useEffect(() => {
    let vivo = true
    setCargando(true)
    api.leer(id)
      .then(e => { if (vivo) { setExp(e); expRef.current = e } })
      .catch(e => vivo && setErrorCarga(e.message))
      .finally(() => vivo && setCargando(false))
    return () => { vivo = false }
  }, [id])

  // ---- Guardado automático ----
  // Los guardados van en cola, uno detrás de otro: cada uno parte de la versión que devolvió el anterior.
  // Si otra persona ha guardado entre medias (análisis compartido), el servidor responde «conflicto».
  const resolverConflicto = useCallback((err) => {
    const actual = err.data?.expediente
    if (!actual) return
    modal.confirm({
      title: 'Otra persona ha cambiado este análisis',
      content: `${err.message} Puedes cargar su versión (perderás tus últimos cambios sin guardar) o guardar los tuyos encima de los suyos.`,
      okText: 'Cargar su versión',
      cancelText: 'Guardar los míos encima',
      // Que cerrar con Esc no cuente como «guardar encima»
      keyboard: false,
      maskClosable: false,
      onOk: () => {
        clearTimeout(timer.current)
        expRef.current = actual
        setExp(actual)
        setGuardado('ok')
      },
      onCancel: () => {
        expRef.current = { ...expRef.current, actualizado: actual.actualizado }
        guardarRef.current().catch(() => {})
      }
    })
  }, [modal])

  const guardarYa = useCallback(() => {
    clearTimeout(timer.current)
    const tarea = cola.current.catch(() => {}).then(async () => {
      const e = expRef.current
      if (!e) return
      setGuardado('guardando')
      try {
        const r = await api.guardar(e.id, { datos: e.datos, resultados: e.resultados, estado: calcularEstado(e), base: e.actualizado })
        // Solo cambia la versión: lo que se haya tecleado mientras tanto se conserva
        expRef.current = { ...expRef.current, actualizado: r.actualizado, datos: { ...expRef.current.datos, ultima_edicion: r.datos?.ultima_edicion } }
        setExp(expRef.current)
        setGuardado('ok')
      } catch (err) {
        setGuardado('error')
        if (err.code === 'conflicto') resolverConflicto(err)
        else message.error(`No se pudo guardar: ${err.message}`)
        throw err
      }
    })
    cola.current = tarea
    return tarea
  }, [message, resolverConflicto])
  guardarRef.current = guardarYa

  const actualizar = useCallback((next, inmediato = false) => {
    expRef.current = next
    setExp(next)
    setGuardado('pendiente')
    clearTimeout(timer.current)
    if (inmediato) guardarYa().catch(() => {})
    else timer.current = setTimeout(() => guardarYa().catch(() => {}), 800)
  }, [guardarYa])

  useEffect(() => () => clearTimeout(timer.current), [])

  // ---- Cambios ----
  const cambiarDatos = (seccion, datos) => {
    const e = expRef.current
    actualizar({
      ...e,
      datos: { ...e.datos, [seccion]: datos },
      resultados: marcarDesde(e.resultados, INICIO_SECCION[seccion])
    })
  }

  const cambiarResultado = (k, json) => {
    const e = expRef.current
    const r = marcarDesde(e.resultados, ORDEN_IA.indexOf(k) + 1)
    r[k] = { ...r[k], json, aprobado: false }
    actualizar({ ...e, resultados: r })
  }

  const aprobar = (k) => {
    const e = expRef.current
    const r = { ...e.resultados, [k]: { ...e.resultados[k], aprobado: true, desactualizado: false } }
    actualizar({ ...e, resultados: r }, true)
  }

  const cambiarMarcas = (marcas) => {
    const e = expRef.current
    actualizar({ ...e, resultados: { ...e.resultados, control: { ...e.resultados.control, marcas } } })
  }

  const analizar = async (k) => {
    setErrores(x => ({ ...x, [k]: null }))
    setEjecutando(k)
    try {
      await guardarYa()
      const res = await api.analizar(id, k)
      expRef.current = res.expediente
      setExp(res.expediente)
      setFormAbierto(x => ({ ...x, [paso]: false }))
      setTimeout(() => document.getElementById(`res-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
      const seg = (res.uso?.ms / 1000).toFixed(1)
      message.success(`${NOMBRE_IA[k]} listo en ${seg} s. Revísalo y apruébalo.`)
    } catch (err) {
      setErrores(x => ({
        ...x,
        [k]: err.code === 'validacion'
          ? `La IA no devolvió una respuesta válida después de dos intentos. Vuelve a probar. Detalle: ${err.message}`
          : err.message
      }))
    } finally {
      setEjecutando(null)
    }
  }

  const relanzar = (k) => {
    const r = exp.resultados?.[k]
    if (!r?.json) return analizar(k)
    modal.confirm({
      title: `¿Volver a generar «${NOMBRE_IA[k]}»?`,
      content: 'Se perderán las ediciones que hayas hecho en este resultado y los pasos siguientes quedarán desactualizados.',
      okText: 'Volver a generar',
      cancelText: 'Cancelar',
      onOk: () => analizar(k)
    })
  }

  // Publicar en la biblioteca: lo decide el servidor; aquí solo se refleja el estado
  const publicar = async (si) => {
    setPublicando(true)
    try {
      await guardarYa()
      const { publicacion, actualizado } = await api.publicar(id, si)
      const e = { ...expRef.current, actualizado, datos: { ...expRef.current.datos, publicacion } }
      expRef.current = e
      setExp(e)
      message.success(si ? 'Publicado en la biblioteca: el resto de usuarios puede verlo y editarlo.' : 'Retirado de la biblioteca: solo tú puedes verlo.')
    } catch (err) {
      if (err.code !== 'conflicto') message.error(err.message)
    } finally {
      setPublicando(false)
    }
  }

  const duplicar = async () => {
    setDuplicando(true)
    try {
      await guardarYa().catch(() => {})
      const copia = await api.duplicar(id)
      message.success('Copia creada en tus análisis. Puedes adaptarla a tu área sin tocar el original.')
      navigate(`/expedientes/${copia.id}?paso=0`)
    } catch (err) {
      message.error(err.message)
    } finally {
      setDuplicando(false)
    }
  }

  const completar = () => {
    if (pasoDef.form) {
      setFormAbierto(x => ({ ...x, [paso]: true }))
      setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    }
    else irA(3)
  }

  // ---- Render ----
  if (cargando) return <div className="flex-center" style={{ minHeight: 300 }}><Spin size="large" /></div>
  if (errorCarga || !exp) {
    return (
      <Alert type="error" showIcon message="No se pudo abrir el expediente" description={errorCarga}
        action={<Button onClick={() => navigate('/expedientes')}>Volver</Button>} />
    )
  }

  const g = exp.datos?.general || {}
  const faltan = pasoDef.form ? faltantes(pasoDef.form, exp.datos?.[pasoDef.seccion]) : []
  const ocupado = !!ejecutando

  const bloqueos = (k) => REQUISITOS[k].filter(p => {
    const r = exp.resultados?.[p]
    return !r?.aprobado || r?.desactualizado
  })

  const generalIncompleto = faltantes(PASOS[0].form, exp.datos?.general).length > 0

  const bloqueResultado = (k) => {
    const r = exp.resultados?.[k]
    const Vista = VISTAS[k]
    const bloq = bloqueos(k)
    const sinForm = !pasoDef.form
    const puede = !ocupado && !bloq.length && !generalIncompleto && (sinForm ? true : faltan.length === 0)
    const motivo = generalIncompleto
      ? 'Completa antes los datos del análisis (paso 0).'
      : bloq.length
        ? `Antes tienes que aprobar: ${bloq.map(b => NOMBRE_IA[b]).join(', ')}.`
        : faltan.length && !sinForm
          ? `Faltan campos obligatorios: ${faltan.join(' · ')}`
          : null

    const set = (ruta, v) => cambiarResultado(k, setIn(r.json, ruta, v))

    return (
      <div key={k} className="resultado">
        <div className="accion-barra">
          <Tooltip title={motivo}>
            <Button
              type="primary"
              icon={r?.json ? <ReloadOutlined /> : <ThunderboltOutlined />}
              onClick={() => relanzar(k)}
              disabled={!puede}
              loading={ejecutando === k}
            >
              {r?.json ? 'Volver a generar' : BOTON_IA[k]}
            </Button>
          </Tooltip>
          {motivo && !ocupado && <span className="accion-motivo"><LockOutlined /> {motivo}</span>}
        </div>

        {ejecutando === k && (
          <div className="ia-trabajando">
            <Spin /> <span>La IA está trabajando en «{NOMBRE_IA[k]}». Puede tardar hasta un minuto.</span>
          </div>
        )}

        {errores[k] && <Alert type="error" showIcon message="No se pudo completar el análisis" description={errores[k]} closable onClose={() => setErrores(x => ({ ...x, [k]: null }))} />}

        {r?.json && (
          <div id={`res-${k}`} className={`resultado-card ${r.desactualizado ? 'desactualizado' : ''}`}>
            <div className="resultado-head">
              <div>
                <h2 className="resultado-titulo">{NOMBRE_IA[k]}</h2>
                <div className="resultado-meta">
                  Generado el {new Date(r.fecha).toLocaleString('es-ES')} ·{' '}
                  {r.desactualizado
                    ? <Tag color="orange">Desactualizado</Tag>
                    : r.aprobado ? <Tag color="green">Aprobado</Tag> : <Tag>Sin aprobar</Tag>}
                  <span className="resultado-ayuda">Haz clic en el lápiz para corregir cualquier texto.</span>
                </div>
              </div>
              <div className="resultado-acciones">
                {(!r.aprobado || r.desactualizado) && (
                  <Button type="primary" icon={<CheckOutlined />} onClick={() => aprobar(k)} disabled={ocupado}>
                    {r.desactualizado ? 'Aprobar igualmente' : 'Aprobar'}
                  </Button>
                )}
              </div>
            </div>

            {r.desactualizado && (
              <Alert type="warning" showIcon style={{ marginBottom: 16 }}
                message="Ha cambiado algo en un paso anterior"
                description="Este resultado se generó con datos que ya no son los actuales. Vuelve a generarlo, o apruébalo igualmente si el cambio no le afecta." />
            )}

            <Comunes json={r.json} set={set} readOnly={ocupado} onCompletar={completar} />
            <Vista json={r.json} set={set} readOnly={ocupado} marcas={r.marcas} onMarcas={cambiarMarcas} resultados={exp.resultados} />
          </div>
        )}
      </div>
    )
  }

  const hayResultado = pasoDef.ia.some(k => exp.resultados?.[k]?.json)
  const hayAlgunResultado = ORDEN_IA.some(k => exp.resultados?.[k]?.json)
  const mostrarForm = !hayResultado || formAbierto[paso] === true

  const todosAprobados = pasoDef.ia.length > 0 && pasoDef.ia.every(k => exp.resultados?.[k]?.aprobado && !exp.resultados?.[k]?.desactualizado)

  // Análisis de otra persona publicado en la biblioteca: se edita igual, pero sin publicar ni borrar
  // Un administrador también abre los no publicados de su empresa (comoAdmin)
  const ajeno = exp.propio === false
  const desdeBiblioteca = (ajeno && !exp.comoAdmin && location.state?.desde !== 'empresa') || location.state?.desde === 'biblioteca'
  const ue = exp.datos?.ultima_edicion
  const fmtFecha = (f) => new Date(f).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

  return (
    <div className="expediente">
      <div className="header-main">
        <div style={{ minWidth: 0 }}>
          <button type="button" className="btn-link volver" onClick={() => navigate(desdeBiblioteca ? '/biblioteca' : '/expedientes')}>
            <ArrowLeftOutlined /> {desdeBiblioteca ? 'Biblioteca de procesos' : 'Mis análisis'}
          </button>
          <h1 className="header-title">{g.nombre_proceso || 'Nuevo análisis'}</h1>
          <p className="header-subtitle">
            {[g.area_negocio, g.funcion === 'Otra' ? g.funcion_otra : g.funcion, g.pais].filter(Boolean).join(' · ') || 'Completa los datos del análisis para empezar'}
            <span className={`guardado guardado-${guardado}`}>
              {{ ok: 'Guardado', pendiente: 'Cambios sin guardar', guardando: 'Guardando…', error: 'Error al guardar' }[guardado]}
            </span>
          </p>
          {(ajeno || exp.datos?.publicacion?.publicado) && (
            <p className="compartido-info">
              <TeamOutlined />{' '}
              {exp.comoAdmin
                ? <>Análisis de <b>{exp.autor}</b>, sin publicar. Lo ves porque eres administrador de la empresa: los cambios que hagas los verá su autor.</>
                : ajeno ? <>Compartido por <b>{exp.autor}</b>. Los cambios que hagas los verán todos.</> : 'Compartido en la biblioteca: el resto de usuarios puede editarlo.'}
              {ue?.por && ue.fecha && <span className="compartido-ultima"> Última edición: {ue.por === exp.autor && !ajeno ? 'tú' : ue.por}, {fmtFecha(ue.fecha)}.</span>}
            </p>
          )}
        </div>
        <div className="header-actions">
          {ajeno ? (
            <Tooltip title="Crea una copia en tus análisis para adaptarla sin tocar el original.">
              <Button icon={<CopyOutlined />} loading={duplicando} onClick={duplicar}>Duplicar en mis análisis</Button>
            </Tooltip>
          ) : (
            <Tooltip title="Si lo publicas, el resto de usuarios lo verá en la Biblioteca de procesos y podrá editarlo o duplicarlo. Solo tú puedes retirarlo o borrarlo.">
              <label className="publicar">
                <Switch size="small" checked={!!exp.datos?.publicacion?.publicado} loading={publicando} onChange={publicar} />
                <span>Publicar en la biblioteca</span>
              </label>
            </Tooltip>
          )}
          <Button icon={<DownloadOutlined />} onClick={() => descargarMarkdown(exp)}>Exportar Markdown</Button>
          <Tooltip title={hayAlgunResultado ? null : 'Todavía no hay resultados que exportar'}>
            <Button type="primary" icon={<FileWordOutlined />} disabled={!hayAlgunResultado} onClick={() => guardarYa().catch(() => {}).finally(() => setWordAbierto(true))}>Exportar Word</Button>
          </Tooltip>
        </div>
      </div>
      <ExportarWord exp={exp} open={wordAbierto} onClose={() => setWordAbierto(false)} />

      <BarraPasos exp={exp} actual={paso} onIr={irA} />

      <div className="paso-cuerpo">
        <div className="paso-intro">
          <h2 className="paso-h2">{pasoDef.n} · {pasoDef.titulo}</h2>
          {pasoDef.descripcion && <p className="paso-desc">{pasoDef.descripcion}</p>}
        </div>

        {pasoDef.form && hayResultado && !mostrarForm && (
          <div ref={formRef} className="form-plegado">
            <span>Datos del formulario guardados. Si los cambias, el resultado quedará desactualizado.</span>
            <Button icon={<EditOutlined />} onClick={() => setFormAbierto(x => ({ ...x, [paso]: true }))}>Ver o editar datos</Button>
          </div>
        )}

        {pasoDef.form && mostrarForm && (
          <div ref={formRef} className="form-card">
            {hayResultado && (
              <div className="form-plegar">
                <Button type="link" icon={<UpOutlined />} onClick={() => setFormAbierto(x => ({ ...x, [paso]: false }))}>Ocultar formulario</Button>
              </div>
            )}
            <Alert
              type="info"
              showIcon
              className="aviso-datos"
              message="No incluyas datos personales de clientes ni de empleados, ni información confidencial que no deba salir del área. Usa roles, no nombres."
            />
            {pasoDef.key === 'captura' && (
              <EntradaAsistida expId={id} datos={exp.datos?.captura || {}} onAplicar={d => cambiarDatos('captura', d)} disabled={ocupado} />
            )}
            <FormRenderer
              form={pasoDef.form}
              datos={exp.datos?.[pasoDef.seccion] || {}}
              onChange={d => cambiarDatos(pasoDef.seccion, d)}
              disabled={ocupado}
            />
            {paso === 0 && (
              <div className="accion-barra">
                <Button type="primary" icon={<ArrowRightOutlined />} disabled={faltan.length > 0} onClick={() => { guardarYa().catch(() => {}); irA(1) }}>
                  Continuar
                </Button>
                {faltan.length > 0 && <span className="accion-motivo">Faltan: {faltan.join(' · ')}</span>}
              </div>
            )}
          </div>
        )}

        {pasoDef.ia.map(bloqueResultado)}

        {todosAprobados && paso < 5 && (
          <div className="siguiente">
            <Button type="primary" size="large" icon={<ArrowRightOutlined />} onClick={() => irA(paso + 1)}>
              Siguiente: {PASOS[paso + 1].titulo}
            </Button>
          </div>
        )}
        {todosAprobados && paso === 5 && (
          <Alert type="success" showIcon message="Análisis completado"
            description="Descárgalo como documento Word, con portada, gráficos e índice, o en Markdown."
            action={<Button type="primary" icon={<FileWordOutlined />} onClick={() => setWordAbierto(true)}>Exportar Word</Button>} />
        )}
      </div>
    </div>
  )
}
