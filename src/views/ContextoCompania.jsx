// Contexto de la compañía (mejora 8): lo que la IA sabe de la empresa.
// Todos lo ven y pueden proponer cambios; los administradores lo editan por secciones,
// con historial de versiones y vuelta atrás. Cada cambio se aplica al siguiente análisis.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { App as AntdApp, Alert, Badge, Button, Drawer, Empty, Input, Modal, Popconfirm, Spin, Switch, Table, Tag, Tooltip } from 'antd'
import {
  EditOutlined, HistoryOutlined, DownloadOutlined, InboxOutlined, MessageOutlined, ArrowUpOutlined,
  ArrowDownOutlined, DeleteOutlined, PlusOutlined, SaveOutlined, RollbackOutlined, CheckOutlined,
  CloseOutlined, FileTextOutlined, TableOutlined, UploadOutlined, FileAddOutlined
} from '@ant-design/icons'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { api } from '../services/api'
import { componerMarkdown, medir, validarSecciones, diferencias, idUnico, parsearMarkdown } from '../utils/contextoMd'
import { plantillaContexto } from '../config/plantillaContexto'
import { registrarGuardia } from '../utils/salidaSinGuardar'
import '../styles/contexto.css'

const AVISO_EDICION = 'Lo que escribas aquí lo usa la IA en todos los análisis de la empresa. No incluyas datos personales ni información confidencial.'
const AVISO_SALIDA = 'Si sales ahora, se perderán los cambios del contexto que no has guardado.'

const miles = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')
const unos = (t) => miles(t >= 1000 ? Math.round(t / 100) * 100 : t)
const fecha = (d) => (d ? new Date(d).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—')
const copia = (v) => JSON.parse(JSON.stringify(v))

// ---------- Lectura ----------
const enlaces = { a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> }
const enLinea = { ...enlaces, p: ({ children }) => <>{children}</> }

function Md({ children, linea = false }) {
  if (!children?.trim()) return null
  return linea
    ? <Markdown remarkPlugins={[remarkGfm]} components={enLinea}>{children}</Markdown>
    : <div className="ctx-md"><Markdown remarkPlugins={[remarkGfm]} components={enlaces}>{children}</Markdown></div>
}

function TablaLectura({ s }) {
  const columnas = s.columnas.map((c, i) => ({
    title: c || '\u00A0',
    dataIndex: i,
    key: i,
    className: i === 0 ? 'ctx-col-primera' : undefined,
    render: (v) => <Md linea>{v}</Md>
  }))
  const datos = s.filas.map((f, k) => ({ key: k, ...Object.fromEntries(f.map((v, i) => [i, v])) }))
  return (
    <div className="ctx-tabla-ancho">
      <Table size="small" bordered columns={columnas} dataSource={datos} pagination={false} className="ctx-tabla" locale={{ emptyText: 'Tabla sin filas' }} />
    </div>
  )
}

function CuerpoSeccion({ s }) {
  if (s.tipo === 'tabla') {
    return (
      <>
        <Md>{s.intro}</Md>
        <TablaLectura s={s} />
        <Md>{s.nota}</Md>
      </>
    )
  }
  return s.contenido?.trim() ? <Md>{s.contenido}</Md> : <p className="cell-muted">Sección sin texto.</p>
}

function SeccionLectura({ s, onProponer, marca, prefijo = 'ctx' }) {
  return (
    <section id={`${prefijo}-${s.id}`} className="ctx-seccion" aria-labelledby={`${prefijo}-t-${s.id}`}>
      <header className="ctx-seccion-cab">
        <h2 id={`${prefijo}-t-${s.id}`} className="ctx-seccion-titulo">{s.titulo}</h2>
        {marca}
        {onProponer && (
          <Button type="text" size="small" icon={<MessageOutlined />} onClick={() => onProponer(s)}>Proponer un cambio</Button>
        )}
      </header>
      <CuerpoSeccion s={s} />
    </section>
  )
}

// Contador de tamaño: ámbar a partir del 80 % y rojo al superar el límite
function Tamano({ caracteres, tokens, limite }) {
  const pct = limite ? caracteres / limite : 0
  const nivel = pct > 1 ? 'excede' : pct >= 0.8 ? 'alto' : 'ok'
  return (
    <div className={`ctx-tamano is-${nivel}`}>
      <div className="ctx-tamano-texto">
        {miles(caracteres)} de {miles(limite)} caracteres · unos {unos(tokens)} tokens
      </div>
      <div className="ctx-tamano-barra" role="meter" aria-valuemin={0} aria-valuemax={limite} aria-valuenow={caracteres} aria-label="Tamaño del contexto">
        <span style={{ width: `${Math.min(100, pct * 100)}%` }} />
      </div>
    </div>
  )
}

function Indice({ secciones, marcas }) {
  const ir = (id) => document.getElementById(`ctx-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return (
    <nav className="ctx-indice" aria-label="Secciones del contexto">
      <div className="ctx-indice-titulo">Secciones</div>
      <ol>
        {secciones.map(s => (
          <li key={s.id}>
            <button type="button" onClick={() => ir(s.id)}>
              {s.tipo === 'tabla' ? <TableOutlined /> : <FileTextOutlined />}
              <span className="ctx-indice-texto">{s.titulo || 'Sin título'}</span>
              {marcas?.[s.id] && <i className={`ctx-punto is-${marcas[s.id]}`} aria-label="Cambiada" />}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}

// ---------- Edición ----------
function Celda({ value, onChange, placeholder, ariaLabel }) {
  return <Input.TextArea value={value} onChange={e => onChange(e.target.value)} autoSize={{ minRows: 1 }} placeholder={placeholder} aria-label={ariaLabel} />
}

function TablaEditor({ s, cambiar }) {
  const filas = s.filas
  const setCelda = (k, i, v) => cambiar({ filas: filas.map((f, fk) => (fk === k ? f.map((c, ci) => (ci === i ? v : c)) : f)) })
  const mover = (k, d) => {
    const n = [...filas]; const [f] = n.splice(k, 1); n.splice(k + d, 0, f); cambiar({ filas: n })
  }
  const setColumna = (i, v) => cambiar({ columnas: s.columnas.map((c, ci) => (ci === i ? v : c)) })
  const quitarColumna = (i) => cambiar({ columnas: s.columnas.filter((_, ci) => ci !== i), filas: filas.map(f => f.filter((_, ci) => ci !== i)) })
  const anadirColumna = () => cambiar({ columnas: [...s.columnas, `Columna ${s.columnas.length + 1}`], filas: filas.map(f => [...f, '']) })
  return (
    <div className="ctx-tabla-editor">
      <div className="ctx-tabla-scroll">
        <table>
          <thead>
            <tr>
              {s.columnas.map((c, i) => (
                <th key={i}>
                  <div className="ctx-th">
                    <Input value={c} onChange={e => setColumna(i, e.target.value)} placeholder="Columna" aria-label={`Título de la columna ${i + 1}`} />
                    {s.columnas.length > 1 && (
                      <Popconfirm title="¿Quitar esta columna y sus datos?" okText="Quitar" cancelText="No" onConfirm={() => quitarColumna(i)}>
                        <Button type="text" size="small" icon={<CloseOutlined />} aria-label={`Quitar la columna ${c || i + 1}`} />
                      </Popconfirm>
                    )}
                  </div>
                </th>
              ))}
              <th className="ctx-acciones-col"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f, k) => (
              <tr key={k}>
                {s.columnas.map((c, i) => (
                  <td key={i}><Celda value={f[i] ?? ''} onChange={v => setCelda(k, i, v)} ariaLabel={`${c || `Columna ${i + 1}`}, fila ${k + 1}`} /></td>
                ))}
                <td className="ctx-acciones-col">
                  <div className="ctx-fila-acciones">
                    <Tooltip title="Subir"><Button type="text" size="small" icon={<ArrowUpOutlined />} disabled={k === 0} onClick={() => mover(k, -1)} aria-label={`Subir la fila ${k + 1}`} /></Tooltip>
                    <Tooltip title="Bajar"><Button type="text" size="small" icon={<ArrowDownOutlined />} disabled={k === filas.length - 1} onClick={() => mover(k, 1)} aria-label={`Bajar la fila ${k + 1}`} /></Tooltip>
                    <Tooltip title="Quitar la fila"><Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => cambiar({ filas: filas.filter((_, fk) => fk !== k) })} aria-label={`Quitar la fila ${k + 1}`} /></Tooltip>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="ctx-tabla-pie">
        <Button size="small" icon={<PlusOutlined />} onClick={() => cambiar({ filas: [...filas, s.columnas.map(() => '')] })}>Añadir fila</Button>
        <Button size="small" type="text" icon={<PlusOutlined />} onClick={anadirColumna} disabled={s.columnas.length >= 12}>Añadir columna</Button>
        <span className="cell-muted">{filas.length} fila{filas.length === 1 ? '' : 's'}</span>
      </div>
    </div>
  )
}

function TextoConVista({ value, onChange, placeholder, minRows = 4, etiqueta }) {
  return (
    <div className="ctx-texto-vista">
      <div>
        <div className="ctx-etiqueta">{etiqueta}</div>
        <Input.TextArea value={value} onChange={e => onChange(e.target.value)} autoSize={{ minRows, maxRows: 24 }} placeholder={placeholder} aria-label={etiqueta} />
      </div>
      <div className="ctx-vista" aria-label="Vista previa">
        <div className="ctx-etiqueta">Vista previa</div>
        {value?.trim() ? <Md>{value}</Md> : <p className="cell-muted">Sin texto.</p>}
      </div>
    </div>
  )
}

function SeccionEditor({ s, i, total, cambiar, mover, quitar }) {
  return (
    <section id={`ctx-${s.id}`} className="ctx-seccion is-editando" aria-label={`Sección ${s.titulo || i + 1}`}>
      <header className="ctx-seccion-cab">
        <Input value={s.titulo} onChange={e => cambiar({ titulo: e.target.value })} placeholder="Título de la sección" className="ctx-titulo-input" status={s.titulo.trim() ? '' : 'error'} aria-label="Título de la sección" maxLength={120} />
        <Tag>{s.tipo === 'tabla' ? 'Tabla' : 'Texto'}</Tag>
        <div className="ctx-seccion-acciones">
          <Tooltip title="Subir la sección"><Button type="text" icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => mover(-1)} aria-label="Subir la sección" /></Tooltip>
          <Tooltip title="Bajar la sección"><Button type="text" icon={<ArrowDownOutlined />} disabled={i === total - 1} onClick={() => mover(1)} aria-label="Bajar la sección" /></Tooltip>
          <Popconfirm title="¿Quitar esta sección?" description="Se puede recuperar desde el historial después de guardar." okText="Quitar" okButtonProps={{ danger: true }} cancelText="No" onConfirm={quitar}>
            <Tooltip title="Quitar la sección"><Button type="text" danger icon={<DeleteOutlined />} aria-label="Quitar la sección" /></Tooltip>
          </Popconfirm>
        </div>
      </header>
      {s.tipo === 'tabla' ? (
        <div className="ctx-tabla-bloque">
          <TextoConVista etiqueta="Texto antes de la tabla (opcional)" value={s.intro || ''} onChange={v => cambiar({ intro: v })} minRows={1} />
          <TablaEditor s={s} cambiar={cambiar} />
          <TextoConVista etiqueta="Nota debajo de la tabla (opcional)" value={s.nota || ''} onChange={v => cambiar({ nota: v })} minRows={1} />
        </div>
      ) : (
        <TextoConVista etiqueta="Texto (Markdown)" value={s.contenido || ''} onChange={v => cambiar({ contenido: v })} placeholder="Escribe en Markdown: **negrita**, listas con «- », enlaces [texto](https://…)" />
      )}
    </section>
  )
}

// ---------- Pantalla ----------
export default function ContextoCompania() {
  const { message, modal } = AntdApp.useApp()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [editando, setEditando] = useState(false)
  const [borrador, setBorrador] = useState([])
  const [base, setBase] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [comentarioAbierto, setComentarioAbierto] = useState(false)
  const [comentario, setComentario] = useState('')
  const [historialAbierto, setHistorialAbierto] = useState(false)
  const [propuestasAbiertas, setPropuestasAbiertas] = useState(false)
  const [propuestas, setPropuestas] = useState([])
  const [proponiendo, setProponiendo] = useState(null)
  const archivoRef = useRef(null)

  const cargar = useCallback(async () => {
    try {
      const d = await api.contexto()
      setDatos(d)
      setError('')
      if (d.puedeEditar) api.propuestas().then(setPropuestas).catch(() => setPropuestas([]))
      return d
    } catch (e) {
      setError(e.message)
      return null
    }
  }, [])

  useEffect(() => { cargar() }, [cargar])

  // Cambios sin guardar: aviso al salir por el menú o al cerrar la pestaña
  const sinGuardar = editando && datos && JSON.stringify(borrador) !== JSON.stringify(datos.secciones)
  const sinGuardarRef = useRef(false)
  sinGuardarRef.current = sinGuardar
  useEffect(() => registrarGuardia(() => (sinGuardarRef.current ? AVISO_SALIDA : '')), [])

  const medida = useMemo(() => {
    if (!datos) return null
    return editando ? medir(borrador, datos.limite) : { caracteres: datos.caracteres, tokens: datos.tokens, limite: datos.limite }
  }, [datos, editando, borrador])

  if (error && !datos) return <Alert type="error" showIcon message="No se pudo cargar el contexto de la compañía" description={error} action={<Button onClick={cargar}>Reintentar</Button>} />
  if (!datos) return <div className="flex-center" style={{ minHeight: 300 }}><Spin size="large" /></div>

  const excede = medida.caracteres > medida.limite
  const puedeProponer = datos.edicion && !editando

  // ---- Acciones ----
  const empezar = () => { setBorrador(copia(datos.secciones)); setBase(datos.version); setEditando(true) }
  // Empezar con otras secciones (plantilla o .md importado): se revisan en el editor y no se
  // guarda nada hasta pulsar «Guardar»
  const empezarCon = (secciones, aviso) => {
    if (!secciones.length) { message.error('No se ha encontrado ninguna sección en el archivo.'); return }
    setBorrador(secciones); setBase(datos.version); setEditando(true)
    if (aviso) message.info(aviso)
  }
  const usarPlantilla = () => empezarCon(parsearMarkdown(plantillaContexto(datos.empresaNombre || 'la empresa')), 'Plantilla cargada: sustituye las preguntas por las respuestas y guarda.')
  const importar = () => {
    const abrir = () => archivoRef.current?.click()
    if (!datos.secciones.length) return abrir()
    modal.confirm({
      title: '¿Importar un archivo .md?',
      content: 'Sus secciones sustituyen a las actuales en el editor. No se guarda nada hasta que pulses «Guardar», y la versión actual queda en el historial.',
      okText: 'Elegir archivo', cancelText: 'Cancelar', onOk: abrir
    })
  }
  const leerArchivo = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 500000) { message.error('El archivo es demasiado grande (máximo 500 KB).'); return }
    empezarCon(parsearMarkdown(await f.text()), `«${f.name}» importado: revísalo y guarda.`)
  }
  const cancelar = () => {
    if (!sinGuardar) return setEditando(false)
    modal.confirm({ title: '¿Descartar los cambios?', content: AVISO_SALIDA, okText: 'Descartar', okButtonProps: { danger: true }, cancelText: 'Seguir editando', onOk: () => setEditando(false) })
  }
  const cambiarSeccion = (i, cambios) => setBorrador(b => b.map((s, k) => (k === i ? { ...s, ...cambios } : s)))
  const moverSeccion = (i, d) => setBorrador(b => { const n = [...b]; const [s] = n.splice(i, 1); n.splice(i + d, 0, s); return n })
  const quitarSeccion = (i) => setBorrador(b => b.filter((_, k) => k !== i))
  const anadirSeccion = (tipo) => {
    const id = idUnico('nueva-seccion', new Set(borrador.map(s => s.id)))
    const s = tipo === 'tabla'
      ? { id, titulo: 'Nueva tabla', tipo: 'tabla', intro: '', columnas: ['Columna 1', 'Columna 2'], filas: [['', '']], nota: '' }
      : { id, titulo: 'Nueva sección', tipo: 'texto', contenido: '' }
    setBorrador(b => [...b, s])
    setTimeout(() => document.getElementById(`ctx-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }

  const pedirComentario = () => {
    const { errores } = validarSecciones(borrador)
    if (errores.length) {
      return modal.error({ title: 'Revisa el contexto antes de guardar', content: <ul className="ctx-errores">{errores.slice(0, 8).map((e, i) => <li key={i}>{e}</li>)}</ul> })
    }
    setComentario('')
    setComentarioAbierto(true)
  }

  const guardar = async () => {
    setGuardando(true)
    try {
      const r = await api.guardarContexto({ secciones: borrador, comentario: comentario.trim(), versionBase: base })
      setComentarioAbierto(false)
      setEditando(false)
      await cargar()
      message.success(`Guardada la versión ${r.version}. Se aplica desde el siguiente análisis.`)
    } catch (e) {
      setComentarioAbierto(false)
      if (e.status === 409) {
        modal.confirm({
          title: 'Alguien ha cambiado el contexto mientras editabas',
          content: 'Tus cambios no se han guardado y siguen en pantalla. Descárgalos si los necesitas, carga la versión nueva y vuelve a aplicarlos.',
          okText: 'Cargar la versión nueva',
          cancelText: 'Descargar mis cambios',
          onOk: async () => { setEditando(false); await cargar() },
          onCancel: () => descargar(borrador, 'mis-cambios')
        })
      } else {
        message.error(e.message)
      }
    } finally {
      setGuardando(false)
    }
  }

  const descargar = (secciones = datos.secciones, sufijo = datos.version ? `v${datos.version}` : 'archivo') => {
    const md = componerMarkdown(secciones)
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `contexto-${datos.empresa || 'empresa'}-${sufijo}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const resolver = async (p, estado) => {
    try {
      await api.resolverPropuesta(p.id, estado)
      setPropuestas(ps => ps.filter(x => x.id !== p.id))
      message.success(estado === 'aplicada' ? 'Propuesta marcada como aplicada.' : 'Propuesta descartada.')
    } catch (e) { message.error(e.message) }
  }

  const titulosPorId = Object.fromEntries(datos.secciones.map(s => [s.id, s.titulo]))
  const secciones = editando ? borrador : datos.secciones

  return (
    <div className="contexto">
      <div className="header-main ctx-cabecera">
        <div className="ctx-cabecera-texto">
          <h1 className="header-title">Contexto de la compañía</h1>
          <p className="header-subtitle">
            Lo que la IA sabe de {datos.empresaNombre || 'la empresa'}. Se envía en todos sus análisis, junto con lo que escribes en cada uno.
          </p>
          <p className="ctx-meta">
            {datos.origen === 'supabase'
              ? <>Versión {datos.version} · {fecha(datos.fecha)}{datos.editado_por ? <> · editado por {datos.editado_por}</> : null}</>
              : datos.origen === 'vacio'
                ? <>Sin contexto todavía</>
                : <>Archivo del servidor · actualizado {fecha(datos.fecha)}</>}
          </p>
        </div>
        {!editando && (
          <div className="ctx-cabecera-acciones">
            <Tamano {...medida} />
            <div className="ctx-botones">
              <Button icon={<DownloadOutlined />} onClick={() => descargar()}>Descargar .md</Button>
              {datos.edicion && <Button icon={<HistoryOutlined />} onClick={() => setHistorialAbierto(true)}>Historial</Button>}
              {datos.puedeEditar && (
                <Badge count={propuestas.length} size="small" offset={[-4, 4]}>
                  <Button icon={<InboxOutlined />} onClick={() => setPropuestasAbiertas(true)}>Propuestas</Button>
                </Badge>
              )}
              {datos.puedeEditar && <Button icon={<UploadOutlined />} onClick={importar}>Importar .md</Button>}
              {datos.puedeEditar && <Button type="primary" icon={<EditOutlined />} onClick={empezar}>Editar</Button>}
              <input ref={archivoRef} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" hidden onChange={leerArchivo} />
            </div>
          </div>
        )}
      </div>

      {!datos.edicion && (
        <Alert className="ctx-alerta" type="info" showIcon message="Solo lectura" description="El contexto se lee del archivo del servidor. Para editarlo o proponer cambios desde aquí hace falta Supabase." />
      )}
      {datos.edicion && datos.origen === 'archivo' && datos.puedeEditar && !editando && (
        <Alert className="ctx-alerta" type="info" showIcon message="Aún no hay versiones guardadas" description="Se muestra el archivo del servidor. Al guardar desde «Editar» se crea la versión 1 (o importa el archivo con «npm run contexto:importar»)." />
      )}

      {datos.origen === 'vacio' && !editando && (
        <Alert className="ctx-alerta" type="info" showIcon message="Esta empresa aún no tiene contexto"
          description={datos.puedeEditar
            ? (
              <>
                <p className="ctx-vacio-texto">Mientras tanto, la IA analiza cada proceso solo con lo que escribe el usuario. Empieza con la plantilla (a qué se dedica la empresa, cómo se organiza, sus sistemas, sus normas) o importa un documento que ya tengas en Markdown.</p>
                <div className="ctx-botones">
                  <Button type="primary" icon={<FileAddOutlined />} onClick={usarPlantilla}>Empezar con la plantilla</Button>
                  <Button icon={<UploadOutlined />} onClick={importar}>Importar .md</Button>
                </div>
              </>
            )
            : 'Mientras tanto, la IA analiza cada proceso solo con lo que escribe el usuario. Un administrador de la empresa puede escribirlo.'} />
      )}

      <div className="ctx-layout">
        <Indice secciones={secciones} />

        <div className="ctx-principal">
          {editando && (
            <div className="ctx-barra-edicion" role="region" aria-label="Edición del contexto">
              <Alert type="warning" showIcon message={AVISO_EDICION} />
              <div className="ctx-barra-fila">
                <Tamano {...medida} />
                <div className="ctx-botones">
                  <Button onClick={cancelar}>Cancelar</Button>
                  <Tooltip title={excede ? 'El contexto supera el tamaño máximo. Acórtalo para poder guardar.' : sinGuardar ? '' : 'No hay cambios'}>
                    <Button type="primary" icon={<SaveOutlined />} disabled={excede || !sinGuardar} onClick={pedirComentario}>Guardar</Button>
                  </Tooltip>
                </div>
              </div>
              {excede && <p className="ctx-excede" role="alert">Supera el límite en {miles(medida.caracteres - medida.limite)} caracteres: acorta alguna sección para poder guardar. El límite evita que el contexto ocupe demasiado en cada llamada a la IA.</p>}
            </div>
          )}

          {editando
            ? borrador.map((s, i) => (
              <SeccionEditor key={s.id} s={s} i={i} total={borrador.length}
                cambiar={c => cambiarSeccion(i, c)} mover={d => moverSeccion(i, d)} quitar={() => quitarSeccion(i)} />
            ))
            : datos.secciones.map(s => (
              <SeccionLectura key={s.id} s={s} onProponer={puedeProponer ? setProponiendo : null} />
            ))}

          {editando && (
            <div className="ctx-anadir">
              <Button icon={<FileTextOutlined />} onClick={() => anadirSeccion('texto')}>Añadir sección de texto</Button>
              <Button icon={<TableOutlined />} onClick={() => anadirSeccion('tabla')}>Añadir tabla</Button>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={comentarioAbierto}
        title="Guardar una versión nueva"
        okText="Guardar"
        cancelText="Cancelar"
        confirmLoading={guardando}
        okButtonProps={{ disabled: !comentario.trim() }}
        onOk={guardar}
        onCancel={() => setComentarioAbierto(false)}
        destroyOnClose
      >
        <p className="ctx-modal-texto">Describe en una frase qué has cambiado. Se verá en el historial.</p>
        <Input.TextArea autoFocus value={comentario} onChange={e => setComentario(e.target.value)} maxLength={300} showCount autoSize={{ minRows: 2, maxRows: 5 }} placeholder="Por ejemplo: añadido Concur a los sistemas conocidos" aria-label="Comentario del cambio" />
      </Modal>

      <Proponer seccion={proponiendo} onClose={() => setProponiendo(null)} />

      <Historial
        abierto={historialAbierto}
        onClose={() => setHistorialAbierto(false)}
        vigente={datos}
        puedeRestaurar={datos.puedeEditar}
        onRestaurada={async (r, v) => { setHistorialAbierto(false); await cargar(); message.success(`Restaurada la versión ${v} como versión ${r.version}.`) }}
      />

      <Drawer
        open={propuestasAbiertas}
        onClose={() => setPropuestasAbiertas(false)}
        title={`Propuestas pendientes (${propuestas.length})`}
        width={Math.min(560, window.innerWidth)}
      >
        {!propuestas.length ? <Empty description="No hay propuestas pendientes" /> : (
          <ul className="ctx-propuestas">
            {propuestas.map(p => (
              <li key={p.id} className="ctx-propuesta">
                <div className="ctx-propuesta-cab">
                  <Tag>{titulosPorId[p.seccionId] || p.seccionId}</Tag>
                  <span className="cell-muted">{p.autor} · {fecha(p.fecha)}</span>
                </div>
                <p className="ctx-propuesta-texto">{p.texto}</p>
                <div className="ctx-botones">
                  <Button size="small" icon={<CheckOutlined />} onClick={() => resolver(p, 'aplicada')}>Marcar aplicada</Button>
                  <Button size="small" type="text" danger icon={<CloseOutlined />} onClick={() => resolver(p, 'descartada')}>Descartar</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Drawer>
    </div>
  )
}

function Proponer({ seccion, onClose }) {
  const { message } = AntdApp.useApp()
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  useEffect(() => { if (seccion) setTexto('') }, [seccion])
  const enviar = async () => {
    setEnviando(true)
    try {
      await api.proponerCambio({ seccionId: seccion.id, texto: texto.trim() })
      message.success('Propuesta enviada. La revisará un administrador.')
      onClose()
    } catch (e) { message.error(e.message) } finally { setEnviando(false) }
  }
  return (
    <Modal
      open={!!seccion}
      title={seccion ? `Proponer un cambio en «${seccion.titulo}»` : ''}
      okText="Enviar propuesta"
      cancelText="Cancelar"
      confirmLoading={enviando}
      okButtonProps={{ disabled: texto.trim().length < 3 }}
      onOk={enviar}
      onCancel={onClose}
      destroyOnClose
    >
      <p className="ctx-modal-texto">Explica qué falta, qué sobra o qué está mal. Un administrador lo revisará y, si procede, actualizará el contexto. No incluyas datos personales.</p>
      <Input.TextArea autoFocus value={texto} onChange={e => setTexto(e.target.value)} maxLength={4000} showCount autoSize={{ minRows: 4, maxRows: 12 }} placeholder="Por ejemplo: falta Concur, que usamos para los gastos de viaje" aria-label="Texto de la propuesta" />
    </Modal>
  )
}

const ETIQUETA_DIF = {
  nueva: ['No está en la vigente', 'nueva'],
  cambiada: ['Distinta de la vigente', 'cambiada'],
  quitada: ['Solo en la vigente', 'quitada']
}

function Historial({ abierto, onClose, vigente, puedeRestaurar, onRestaurada }) {
  const { message, modal } = AntdApp.useApp()
  const [versiones, setVersiones] = useState(null)
  const [abiertaV, setAbiertaV] = useState(null)
  const [detalle, setDetalle] = useState(null)
  const [soloCambios, setSoloCambios] = useState(true)

  useEffect(() => {
    if (!abierto) return
    setVersiones(null); setAbiertaV(null); setDetalle(null)
    api.contextoVersiones().then(setVersiones).catch(e => { message.error(e.message); setVersiones([]) })
  }, [abierto, message])

  const abrir = async (v) => {
    setAbiertaV(v); setDetalle(null)
    try { setDetalle(await api.contextoVersion(v)) } catch (e) { message.error(e.message); setAbiertaV(null) }
  }

  const restaurar = (v) => modal.confirm({
    title: `¿Restaurar la versión ${v}?`,
    content: 'Se crea una versión nueva con su contenido. El historial no se borra: podrás volver a la actual cuando quieras.',
    okText: 'Restaurar',
    cancelText: 'Cancelar',
    onOk: async () => {
      try { onRestaurada(await api.restaurarContexto(v), v) } catch (e) { message.error(e.message) }
    }
  })

  const esVigente = detalle && detalle.version === vigente.version
  const dif = detalle ? diferencias(vigente.secciones, detalle.secciones) : {}
  const cambios = Object.values(dif).filter(x => x !== 'igual').length
  const quitadas = vigente.secciones.filter(s => dif[s.id] === 'quitada')
  const visibles = detalle ? detalle.secciones.filter(s => !soloCambios || esVigente || dif[s.id] !== 'igual') : []

  return (
    <Drawer
      open={abierto}
      onClose={onClose}
      width={Math.min(abiertaV ? 900 : 520, window.innerWidth)}
      title={abiertaV ? `Versión ${abiertaV}` : 'Historial de versiones'}
      extra={abiertaV && <Button type="text" onClick={() => { setAbiertaV(null); setDetalle(null) }}>Volver al historial</Button>}
    >
      {!versiones ? <div className="flex-center" style={{ minHeight: 200 }}><Spin /></div>
        : !abiertaV ? (
          !versiones.length ? <Empty description="Todavía no hay versiones guardadas" /> : (
            <ol className="ctx-versiones">
              {versiones.map(v => (
                <li key={v.version}>
                  <button type="button" onClick={() => abrir(v.version)}>
                    <span className="ctx-version-num">v{v.version}</span>
                    <span className="ctx-version-texto">
                      <span className="ctx-version-com">{v.comentario || 'Sin comentario'}</span>
                      <span className="cell-muted">{fecha(v.fecha)} · {v.autor || '—'} · {miles(v.caracteres)} caracteres</span>
                    </span>
                    {v.version === vigente.version && <Tag color="blue">Vigente</Tag>}
                  </button>
                </li>
              ))}
            </ol>
          )
        ) : !detalle ? <div className="flex-center" style={{ minHeight: 200 }}><Spin /></div> : (
          <div className="ctx-detalle">
            <div className="ctx-detalle-cab">
              <div>
                <p className="ctx-version-com">{detalle.comentario || 'Sin comentario'}</p>
                <p className="cell-muted">{fecha(detalle.fecha)} · {detalle.editado_por || '—'} · {miles(detalle.caracteres)} caracteres</p>
                <p className="ctx-meta">{esVigente ? 'Es la versión vigente.' : cambios ? `${cambios} sección${cambios === 1 ? '' : 'es'} distinta${cambios === 1 ? '' : 's'} de la vigente.` : 'Su contenido es igual al de la vigente.'}</p>
              </div>
              <div className="ctx-botones">
                {!esVigente && <span className="ctx-switch"><Switch size="small" checked={soloCambios} onChange={setSoloCambios} /> Solo lo que cambia</span>}
                <Button icon={<DownloadOutlined />} onClick={() => {
                  const blob = new Blob([componerMarkdown(detalle.secciones)], { type: 'text/markdown;charset=utf-8' })
                  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `contexto-${vigente.empresa}-v${detalle.version}.md`; a.click(); URL.revokeObjectURL(a.href)
                }}>Descargar .md</Button>
                {puedeRestaurar && !esVigente && <Button type="primary" icon={<RollbackOutlined />} onClick={() => restaurar(detalle.version)}>Restaurar esta versión</Button>}
              </div>
            </div>
            {visibles.map(s => (
              <SeccionLectura key={s.id} prefijo="hist" s={s} marca={!esVigente && ETIQUETA_DIF[dif[s.id]] && <Tag className={`ctx-dif is-${ETIQUETA_DIF[dif[s.id]][1]}`}>{ETIQUETA_DIF[dif[s.id]][0]}</Tag>} />
            ))}
            {!esVigente && quitadas.map(s => (
              <SeccionLectura key={`q-${s.id}`} prefijo="hist-q" s={s} marca={<Tag className="ctx-dif is-quitada">Solo en la vigente</Tag>} />
            ))}
            {!visibles.length && !quitadas.length && <Empty description="No hay diferencias con la vigente" />}
          </div>
        )}
    </Drawer>
  )
}
