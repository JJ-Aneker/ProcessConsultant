// Asistente de entrada (fase 2, etapa 1): rellena el formulario de captura a partir de un
// documento que ya existe o con una entrevista guiada. El usuario revisa siempre antes de
// aplicar; los documentos no se guardan.
import { useEffect, useMemo, useRef, useState } from 'react'
import { App as AntdApp, Alert, Button, Checkbox, Collapse, Input, Modal, Radio, Spin, Tag, Upload } from 'antd'
import { CloudUploadOutlined, MessageOutlined, InboxOutlined, ThunderboltOutlined, CheckOutlined, ReloadOutlined, UserOutlined, RobotOutlined } from '@ant-design/icons'
import { api } from '../services/api'
import { FORM_CAPTURA, faltantes } from '../config/formularios'
import { detectarDatosSensibles, anonimizar, resumenAvisos } from '../utils/datosSensibles'

const MAX_MB = 4
const ACEPTA = '.docx,.pdf,.xlsx,.txt,.md,.csv'
const OBLIGATORIOS = FORM_CAPTURA.filter(f => f.required).length

// ¿El campo del formulario está vacío?
function vacio(k, v) {
  if (v == null || v === '') return true
  if (k === 'sistemas') return !(v?.seleccion?.length)
  if (Array.isArray(v)) return !v.some(r => r && Object.values(r).some(x => x !== '' && x != null))
  return false
}

const hayDatos = (d) => Object.entries(d || {}).some(([k, v]) => !vacio(k, v))

// modo 'vacios': solo rellena lo que está vacío · 'sustituir': la propuesta manda
export function combinar(actual, propuesta, modo) {
  if (modo === 'sustituir') return { ...actual, ...propuesta }
  const out = { ...actual }
  for (const [k, v] of Object.entries(propuesta || {})) if (vacio(k, actual?.[k])) out[k] = v
  return out
}

// ---------- Vista de la propuesta ----------
function VistaPropuesta({ p }) {
  if (!p || !hayDatos(p)) return <p className="asistida-vacia">Todavía no hay datos.</p>
  const sistemas = [...(p.sistemas?.seleccion || []).filter(s => s !== 'Otra'), ...(p.sistemas?.otra ? [p.sistemas.otra] : [])]
  const fila = (label, valor) => valor ? <div className="asistida-fila"><span>{label}</span><div>{valor}</div></div> : null
  return (
    <div className="asistida-propuesta">
      {fila('Empieza cuando', p.disparador)}
      {fila('Termina cuando', p.resultado_final)}
      {p.pasos?.length > 0 && (
        <div className="asistida-fila">
          <span>Pasos</span>
          <ol className="asistida-pasos">
            {p.pasos.map((s, i) => (
              <li key={i}>
                {s.paso}
                <span className="asistida-meta">{[s.quien, s.sistema, s.tiempo_min != null ? `${s.tiempo_min} min` : null].filter(Boolean).join(' · ')}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {p.roles?.length > 0 && fila('Roles', p.roles.map((r, i) => <Tag key={i}>{r.rol}{r.tipo ? ` · ${r.tipo}` : ''}</Tag>))}
      {sistemas.length > 0 && fila('Sistemas', sistemas.map(s => <Tag key={s}>{s}</Tag>))}
      {fila('Frecuencia', [p.frecuencia, p.volumen].filter(Boolean).join(' · '))}
      {fila('Documentación', p.documentacion)}
      {fila('Normas externas', p.normas_externas)}
      {fila('Otros detalles', p.descripcion_libre)}
    </div>
  )
}

function Progreso({ datos }) {
  const falta = faltantes(FORM_CAPTURA, datos || {}).length
  const hechos = OBLIGATORIOS - falta
  return (
    <span className={`asistida-progreso ${falta === 0 ? 'completo' : ''}`}>
      Obligatorios completos: {hechos} de {OBLIGATORIOS}
    </span>
  )
}

// ---------- Subir un documento ----------
function SubirDocumento({ open, onClose, expId, datos, onAplicar }) {
  const { message } = AntdApp.useApp()
  const [fase, setFase] = useState('subir') // subir · revisar · propuesta
  const [leyendo, setLeyendo] = useState(false)
  const [doc, setDoc] = useState(null)
  const [texto, setTexto] = useState('')
  const [ocultar, setOcultar] = useState(true)
  const [rellenando, setRellenando] = useState(false)
  const [res, setRes] = useState(null)
  const [modo, setModo] = useState('vacios')
  const [error, setError] = useState(null)

  const reiniciar = () => { setFase('subir'); setDoc(null); setTexto(''); setRes(null); setError(null); setOcultar(true) }
  useEffect(() => { if (open) { reiniciar(); setModo(hayDatos(datos) ? 'vacios' : 'sustituir') } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const avisos = useMemo(() => detectarDatosSensibles(texto), [texto])

  const leer = async (file) => {
    setError(null)
    if (file.size > MAX_MB * 1024 * 1024) { setError(`El archivo pasa de ${MAX_MB} MB. Sube solo la parte que describe el proceso.`); return false }
    setLeyendo(true)
    try {
      const r = await api.extraerDocumento(file)
      setDoc(r); setTexto(r.texto); setFase('revisar')
    } catch (e) {
      setError(e.message)
    } finally {
      setLeyendo(false)
    }
    return false
  }

  const rellenar = async () => {
    setError(null); setRellenando(true)
    try {
      const r = await api.rellenarDesdeDocumento(expId, { texto: ocultar ? anonimizar(texto) : texto, nombre: doc?.nombre })
      setRes(r); setFase('propuesta')
    } catch (e) {
      setError(e.message)
    } finally {
      setRellenando(false)
    }
  }

  const aplicar = () => {
    onAplicar(combinar(datos, res.propuesta, modo))
    message.success('Formulario rellenado. Revísalo y completa lo que falte antes de analizar.')
    onClose()
  }

  const pie = {
    subir: [<Button key="c" onClick={onClose}>Cancelar</Button>],
    revisar: [
      <Button key="v" onClick={reiniciar} disabled={rellenando}>Otro documento</Button>,
      <Button key="r" type="primary" icon={<ThunderboltOutlined />} onClick={rellenar} loading={rellenando}>Rellenar el formulario con IA</Button>
    ],
    propuesta: [
      <Button key="v" onClick={() => setFase('revisar')}>Volver al texto</Button>,
      <Button key="a" type="primary" icon={<CheckOutlined />} onClick={aplicar}>Aplicar al formulario</Button>
    ]
  }[fase]

  return (
    <Modal open={open} onCancel={onClose} width={760} footer={pie} destroyOnClose
      title={<span><CloudUploadOutlined /> Rellenar desde un documento</span>}>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} closable onClose={() => setError(null)} />}

      {fase === 'subir' && (
        <>
          <p className="asistida-intro">
            Sube un procedimiento, unas instrucciones, tus notas o un Excel con los pasos. La IA lo lee y
            rellena el formulario; tú lo revisas antes de aplicarlo. El documento no se guarda.
          </p>
          <Spin spinning={leyendo} tip="Leyendo el documento…">
            <Upload.Dragger accept={ACEPTA} multiple={false} showUploadList={false} beforeUpload={leer} disabled={leyendo}>
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p className="ant-upload-text">Arrastra el archivo aquí o haz clic para elegirlo</p>
              <p className="ant-upload-hint">
                Mejor en Word (.docx): conserva títulos, listas y tablas. También PDF con texto, Excel (.xlsx) o texto. Hasta {MAX_MB} MB.
              </p>
            </Upload.Dragger>
          </Spin>
        </>
      )}

      {fase === 'revisar' && doc && (
        <>
          <p className="asistida-intro">
            Este es el texto que se enviará a la IA ({doc.nombre}). Puedes borrar lo que no quieras enviar.
            {doc.recortado && ' El documento es largo: solo se usará el principio.'}
          </p>
          {avisos.length > 0 ? (
            <Alert type="warning" showIcon className="asistida-aviso"
              message={`El texto parece incluir datos personales: ${resumenAvisos(avisos)}.`}
              description={
                <>
                  <div className="asistida-ejemplos">Por ejemplo: {avisos.flatMap(a => a.ejemplos).slice(0, 4).join(' · ')}</div>
                  <Checkbox checked={ocultar} onChange={e => setOcultar(e.target.checked)}>
                    Ocultarlos antes de enviarlos (se sustituyen por [EMAIL], [TELÉFONO]…)
                  </Checkbox>
                </>
              } />
          ) : (
            <Alert type="info" showIcon className="asistida-aviso"
              message="No se han encontrado correos, teléfonos ni DNI. Revisa que tampoco haya nombres de personas ni información confidencial." />
          )}
          <Input.TextArea value={texto} onChange={e => setTexto(e.target.value)} autoSize={{ minRows: 8, maxRows: 16 }} disabled={rellenando} className="asistida-texto" />
          {rellenando && <div className="ia-trabajando"><Spin /> <span>La IA está leyendo el documento. Puede tardar hasta un minuto.</span></div>}
        </>
      )}

      {fase === 'propuesta' && res && (
        <>
          <div className="asistida-cabecera">
            <span>Esto es lo que ha encontrado la IA.</span>
            <Progreso datos={combinar(datos, res.propuesta, modo)} />
          </div>
          <VistaPropuesta p={res.propuesta} />
          {res.preguntas?.length > 0 && (
            <Alert type="info" showIcon className="asistida-aviso" message="El documento no dice:"
              description={<ul className="asistida-lista">{res.preguntas.map((q, i) => <li key={i}>{q}</li>)}</ul>} />
          )}
          {hayDatos(datos) && (
            <Radio.Group value={modo} onChange={e => setModo(e.target.value)} className="asistida-modo">
              <Radio value="vacios">Completar solo los campos vacíos</Radio>
              <Radio value="sustituir">Sustituir lo que ya había por la propuesta</Radio>
            </Radio.Group>
          )}
        </>
      )}
    </Modal>
  )
}

// ---------- Entrevista guiada ----------
function Entrevista({ open, onClose, expId, datos, onAplicar }) {
  const { message } = AntdApp.useApp()
  const [historial, setHistorial] = useState([]) // [{ pregunta, porQue, respuesta }]
  const [pregunta, setPregunta] = useState(null)
  const [porQue, setPorQue] = useState('')
  const [propuesta, setPropuesta] = useState(null)
  const [terminado, setTerminado] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [respuesta, setRespuesta] = useState('')
  const [error, setError] = useState(null)
  const finRef = useRef(null)

  const avisos = useMemo(() => detectarDatosSensibles(respuesta), [respuesta])

  // `base`: propuesta sobre la que sigue la entrevista (null = el formulario tal cual)
  const llamar = async (hist, base = propuesta) => {
    setCargando(true); setError(null)
    try {
      const r = await api.entrevista(expId, {
        datos: base ? combinar(datos, base, 'sustituir') : datos,
        historial: hist.map(h => ({ pregunta: h.pregunta, respuesta: h.respuesta }))
      })
      setHistorial(hist); setPropuesta(r.propuesta); setPregunta(r.pregunta); setPorQue(r.porQue); setTerminado(r.terminado)
      return true
    } catch (e) {
      setError(e.message)
      return false
    } finally {
      setCargando(false)
    }
  }

  // Primera pregunta al abrir (si se cierra a medias, al volver se sigue donde estaba)
  useEffect(() => { if (open && pregunta === null && !cargando) llamar([], null) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { finRef.current?.scrollIntoView({ block: 'nearest' }) }, [historial, pregunta, cargando])

  const responder = async (texto) => {
    const r = (texto ?? respuesta).trim()
    if (!r || cargando) return
    // Lo que se guarda en el historial ya va sin datos personales
    const ok = await llamar([...historial, { pregunta, porQue, respuesta: anonimizar(r) }])
    if (ok) setRespuesta('')
  }

  const empezarDeNuevo = () => {
    setHistorial([]); setPregunta(null); setPropuesta(null); setTerminado(false); setRespuesta('')
    llamar([], null)
  }

  const aplicar = () => {
    onAplicar(combinar(datos, propuesta, 'sustituir'))
    message.success('Formulario actualizado con la entrevista. Revísalo antes de analizar.')
    setHistorial([]); setPregunta(null); setPropuesta(null); setTerminado(false)
    onClose()
  }

  const actual = propuesta ? combinar(datos, propuesta, 'sustituir') : datos

  return (
    <Modal open={open} onCancel={onClose} width={820}
      title={<span><MessageOutlined /> Entrevista guiada</span>}
      footer={[
        <Button key="n" icon={<ReloadOutlined />} onClick={empezarDeNuevo} disabled={cargando || !historial.length}>Empezar de nuevo</Button>,
        <Button key="c" onClick={onClose}>Cerrar</Button>,
        <Button key="a" type="primary" icon={<CheckOutlined />} onClick={aplicar} disabled={!propuesta || !historial.length || cargando}>Aplicar al formulario</Button>
      ]}>
      <div className="asistida-cabecera">
        <span>La IA te pregunta lo que necesita, de una en una. Responde con tus palabras.</span>
        <Progreso datos={actual} />
      </div>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }}
        action={<Button size="small" onClick={() => llamar(historial)}>Reintentar</Button>} />}

      <div className="entrevista-chat" aria-live="polite">
        {historial.map((h, i) => (
          <div key={i}>
            <div className="entrevista-msg ia"><RobotOutlined /><div>{h.pregunta}</div></div>
            <div className="entrevista-msg usuario"><div>{h.respuesta}</div><UserOutlined /></div>
          </div>
        ))}
        {pregunta && !cargando && (
          <div className="entrevista-msg ia">
            <RobotOutlined />
            <div>{pregunta}{porQue && <span className="entrevista-porque">{porQue}</span>}</div>
          </div>
        )}
        {cargando && <div className="entrevista-msg ia"><RobotOutlined /><div><Spin size="small" /> <span className="entrevista-porque">Pensando…</span></div></div>}
        {terminado && !cargando && (
          <Alert type="success" showIcon message="Ya tengo lo esencial del proceso."
            description="Pulsa «Aplicar al formulario» y revisa los campos. Después puedes completar lo que quieras a mano." />
        )}
        <div ref={finRef} />
      </div>

      {!terminado && pregunta && (
        <div className="entrevista-respuesta">
          {avisos.length > 0 && (
            <div className="entrevista-aviso">Tu respuesta parece incluir {resumenAvisos(avisos)}. Se ocultarán al enviarla.</div>
          )}
          <Input.TextArea
            value={respuesta}
            onChange={e => setRespuesta(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) responder() }}
            autoSize={{ minRows: 2, maxRows: 6 }}
            placeholder="Escribe tu respuesta (Ctrl + Intro para enviar)"
            disabled={cargando}
            aria-label="Tu respuesta"
          />
          <div className="entrevista-botones">
            <Button onClick={() => responder('No lo sé')} disabled={cargando}>No lo sé</Button>
            <Button type="primary" onClick={() => responder()} disabled={!respuesta.trim()} loading={cargando}>Responder</Button>
          </div>
        </div>
      )}

      <Collapse size="small" className="entrevista-resumen"
        items={[{ key: 'p', label: 'Ver lo que llevo', children: <VistaPropuesta p={actual} /> }]} />
    </Modal>
  )
}

// ---------- Bloque del formulario ----------
export default function EntradaAsistida({ expId, datos, onAplicar, disabled }) {
  const [abierto, setAbierto] = useState(null) // 'documento' | 'entrevista'
  return (
    <div className="asistida">
      <div className="asistida-texto-intro">
        <b>¿Prefieres no rellenarlo a mano?</b>
        <span>Sube un documento que ya tengas o deja que la IA te entreviste. Rellenará el formulario y tú lo revisas.</span>
      </div>
      <div className="asistida-botones">
        <Button icon={<CloudUploadOutlined />} onClick={() => setAbierto('documento')} disabled={disabled}>Subir un documento</Button>
        <Button icon={<MessageOutlined />} onClick={() => setAbierto('entrevista')} disabled={disabled}>Entrevista guiada</Button>
      </div>
      <SubirDocumento open={abierto === 'documento'} onClose={() => setAbierto(null)} expId={expId} datos={datos} onAplicar={onAplicar} />
      <Entrevista open={abierto === 'entrevista'} onClose={() => setAbierto(null)} expId={expId} datos={datos} onAplicar={onAplicar} />
    </div>
  )
}
