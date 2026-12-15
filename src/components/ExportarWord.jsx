// Ventana para exportar el análisis a Word con el estilo y las portadas del Document Generator de TheJTool.
import { useEffect, useState } from 'react'
import { Modal, Radio, Switch, Input, Upload, Spin, Alert, App as AntdApp } from 'antd'
import { FileWordOutlined, PlusOutlined, PictureOutlined } from '@ant-design/icons'
import { api } from '../services/api'

const { Dragger } = Upload
const PREFERENCIAS = 'tpc-word'

function leerPreferencias() {
  try { return JSON.parse(localStorage.getItem(PREFERENCIAS)) || {} } catch { return {} }
}

export default function ExportarWord({ exp, open, onClose, tipoDoc }) {
  const { message } = AntdApp.useApp()
  const pref = leerPreferencias()
  const [modo, setModo] = useState(pref.modo || 'defecto')
  const [seleccion, setSeleccion] = useState(pref.portada || null)
  const [contenido, setContenido] = useState('completo')
  const [graficos, setGraficos] = useState(pref.graficos ?? true)
  const [version, setVersion] = useState('1.0')
  const [portadas, setPortadas] = useState([])
  const [disponible, setDisponible] = useState(true)
  const [cargando, setCargando] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [elegir, setElegir] = useState(false)
  const [generando, setGenerando] = useState(null)
  const [error, setError] = useState(null)

  const hayInforme = !!exp?.resultados?.informe?.json
  const esCompleto = (exp?.tipo || 'completo') === 'completo'

  const cargar = async () => {
    setCargando(true)
    try {
      const r = await api.portadas()
      setDisponible(r.disponible)
      setPortadas(r.portadas || [])
      // La portada recordada puede haberse borrado
      if (seleccion && !(r.portadas || []).some(x => x.path === seleccion.path)) setSeleccion(null)
    } catch (e) {
      setDisponible(false)
      message.error(`No se pudieron cargar las portadas: ${e.message}`)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    if (open) { setError(null); cargar() }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const subir = async (file) => {
    if (file.type !== 'image/png') { message.error('La portada tiene que ser una imagen PNG'); return false }
    setSubiendo(true)
    try {
      const r = await api.subirPortada(file)
      message.success('Portada subida')
      await cargar()
      setSeleccion({ path: r.path, url: r.url, nombre: file.name })
      setModo('personalizada')
      setElegir(false)
    } catch (e) {
      message.error(e.message)
    } finally {
      setSubiendo(false)
    }
    return false
  }

  const generar = async () => {
    setError(null)
    if (modo === 'personalizada' && !seleccion) { setElegir(true); return }
    try {
      localStorage.setItem(PREFERENCIAS, JSON.stringify({ modo, portada: seleccion, graficos }))
    } catch { /* sin persistencia */ }
    setGenerando('Preparando…')
    try {
      const { generarWord, nombreArchivoWord, descargarBlob } = await import('../utils/word/generarWord')
      const blob = await generarWord(exp, {
        contenido: hayInforme && esCompleto ? contenido : 'completo',
        portada: { modo, url: seleccion?.url },
        graficos,
        version,
        tipoDoc
      }, setGenerando)
      descargarBlob(blob, nombreArchivoWord(exp, contenido))
      message.success('Documento Word generado')
      onClose()
    } catch (e) {
      console.error(e)
      setError(e.message)
    } finally {
      setGenerando(null)
    }
  }

  return (
    <Modal
      open={open}
      onCancel={() => !generando && onClose()}
      title={<span><FileWordOutlined /> Exportar a Word</span>}
      okText={generando ? generando : 'Generar Word'}
      okButtonProps={{ loading: !!generando, icon: <FileWordOutlined /> }}
      cancelButtonProps={{ disabled: !!generando }}
      onOk={generar}
      width={680}
      destroyOnHidden
    >
      <p className="word-intro">Mismo estilo que los documentos del Document Generator de TheJTool: portada, ficha del documento, índice, capítulos con tablas y gráficos, y contraportada.</p>

      {hayInforme && esCompleto && (
        <div className="word-campo">
          <span className="word-label">Contenido</span>
          <Radio.Group value={contenido} onChange={e => setContenido(e.target.value)}>
            <Radio value="completo">Análisis completo</Radio>
            <Radio value="informe">Solo informe ejecutivo (para dirección)</Radio>
          </Radio.Group>
        </div>
      )}

      <div className="word-campo">
        <span className="word-label">Portada</span>
        <div className="word-portada">
          <button type="button" className={`word-portada-mini ${modo === 'personalizada' && seleccion ? 'con-imagen' : ''}`} onClick={() => disponible && setElegir(true)} aria-label="Elegir portada">
            {modo === 'personalizada' && seleccion
              ? <img src={seleccion.url} alt="Portada elegida" />
              : <span>{modo === 'defecto' ? 'Por defecto' : 'Sin portada'}</span>}
          </button>
          <div className="word-portada-opciones">
            <Radio.Group value={modo} onChange={e => { setModo(e.target.value); if (e.target.value === 'personalizada' && !seleccion) setElegir(true) }}>
              <div><Radio value="ninguna">Sin portada</Radio></div>
              <div><Radio value="defecto">Portada por defecto</Radio></div>
              <div><Radio value="personalizada" disabled={!disponible}>Personalizada</Radio></div>
            </Radio.Group>
            {!disponible && <span className="word-ayuda">Las portadas personalizadas necesitan Supabase.</span>}
            {disponible && (
              <button type="button" className="btn-link word-portada-btn" onClick={() => setElegir(v => !v)}>
                <PictureOutlined /> {seleccion ? 'Cambiar portada' : portadas.length ? `Elegir entre ${portadas.length} guardadas` : 'Subir una portada'}
              </button>
            )}
          </div>
        </div>
      </div>

      {elegir && disponible && (
        <div className="word-campo">
          <span className="word-ayuda">Imagen PNG en tamaño A4 (794 × 1123 px). Las portadas son las mismas que en TheJTool: las que subas quedan para los dos.</span>
          <div className="word-portadas">
            <Dragger multiple={false} beforeUpload={subir} showUploadList={false} accept=".png" className="word-subir" disabled={subiendo}>
              {subiendo ? <Spin size="small" /> : <><PlusOutlined /><span>Subir PNG</span></>}
            </Dragger>
            {portadas.map(x => (
              <button
                key={x.path}
                type="button"
                className={`word-portada-item ${seleccion?.path === x.path ? 'activa' : ''}`}
                onClick={() => { setSeleccion({ path: x.path, url: x.url, nombre: x.nombre }); setModo('personalizada'); setElegir(false) }}
                title={x.nombre}
              >
                <img src={x.url} alt={x.nombre} loading="lazy" />
              </button>
            ))}
            {cargando && <div className="word-portadas-vacio"><Spin size="small" /></div>}
            {!cargando && !portadas.length && <div className="word-portadas-vacio">Aún no hay portadas guardadas.</div>}
          </div>
        </div>
      )}

      <div className="word-fila">
        <label className="word-campo">
          <span className="word-label">Versión</span>
          <Input value={version} onChange={e => setVersion(e.target.value)} style={{ width: 100 }} />
        </label>
        <label className="word-campo word-switch">
          <Switch checked={graficos} onChange={setGraficos} />
          <span>Incluir gráficos (flujo de trabajo, antes y después, prioridades, IA y hoja de ruta)</span>
        </label>
      </div>

      {error && <Alert type="error" showIcon message="No se pudo generar el documento" description={error} />}
    </Modal>
  )
}
