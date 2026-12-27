import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input, Table, Tag, Tooltip, Segmented, App as AntdApp, Empty } from 'antd'
import { PlusOutlined, CopyOutlined, DeleteOutlined, SearchOutlined, ExperimentOutlined, ShareAltOutlined } from '@ant-design/icons'
import { api } from '../services/api'
import { useYo } from '../hooks/useYo'
import { HERRAMIENTAS } from '../config/herramientas'
import '../styles/analizador.css'

const ESTADO = {
  borrador: { label: 'Borrador', color: 'default' },
  en_curso: { label: 'En curso', color: 'blue' },
  completado: { label: 'Completado', color: 'green' }
}

const PASOS_IA = ['captura', 'diagnostico', 'optimizacion', 'control', 'sop', 'informe']

// Ruta de un expediente según su tipo
export const rutaDe = (e) => (!e.tipo || e.tipo === 'completo' ? `/expedientes/${e.id}` : `/consultas/${e.id}`)

export function useCrearExpediente(tipo = 'completo') {
  const navigate = useNavigate()
  const { message } = AntdApp.useApp()
  const [creando, setCreando] = useState(false)
  const [creandoEjemplo, setCreandoEjemplo] = useState(false)
  const crear = async () => {
    setCreando(true)
    try {
      const e = await api.crear(tipo)
      navigate(tipo === 'completo' ? `/expedientes/${e.id}?paso=0` : rutaDe(e), { state: { tipo } })
    } catch (err) {
      message.error(`No se pudo crear el análisis: ${err.message}`)
    } finally {
      setCreando(false)
    }
  }
  // Ejemplo «Preparar oferta a cliente»: formularios rellenos, se empieza en el paso 1
  const crearEjemplo = async () => {
    setCreandoEjemplo(true)
    try {
      const e = await api.crearEjemplo('preparar-oferta', tipo)
      message.success(tipo === 'completo'
        ? 'Ejemplo creado con los formularios rellenos. Pulsa «Analizar» en cada paso.'
        : 'Ejemplo creado con el formulario relleno.')
      navigate(tipo === 'completo' ? `/expedientes/${e.id}?paso=1` : rutaDe(e), { state: { tipo } })
    } catch (err) {
      message.error(`No se pudo crear el ejemplo: ${err.message}`)
    } finally {
      setCreandoEjemplo(false)
    }
  }
  return { crear, creando, crearEjemplo, creandoEjemplo }
}

// Lista de análisis completos (tipo = 'completo') o historial de una herramienta suelta
export default function Expedientes({ tipo = 'completo' }) {
  const navigate = useNavigate()
  const { message, modal } = AntdApp.useApp()
  const herramienta = HERRAMIENTAS[tipo]
  const { crear, creando, crearEjemplo, creandoEjemplo } = useCrearExpediente(tipo)
  const [items, setItems] = useState([])
  const [cargando, setCargando] = useState(true)
  const [q, setQ] = useState('')
  // Los administradores pueden ver los de toda la empresa
  const { esAdmin, empresa } = useYo()
  // Se recuerda en la sesión, para volver a la misma vista desde un análisis
  const [alcance, setAlcanceState] = useState(() => { try { return sessionStorage.getItem('nagare-alcance') || 'mios' } catch { return 'mios' } })
  const setAlcance = (v) => { setAlcanceState(v); try { sessionStorage.setItem('nagare-alcance', v) } catch { /* sin persistencia */ } }
  const deEmpresa = esAdmin && alcance === 'empresa'

  const cargar = async () => {
    setCargando(true)
    try {
      setItems(await api.listar(tipo, deEmpresa ? 'empresa' : null))
    } catch (err) {
      message.error(`No se pudo cargar la lista: ${err.message}`)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [tipo, deEmpresa]) // eslint-disable-line react-hooks/exhaustive-deps

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return items
    return items.filter(i => [i.nombre, i.area, i.funcion, i.autor].some(v => (v || '').toLowerCase().includes(t)))
  }, [items, q])

  const duplicar = async (id) => {
    try {
      await api.duplicar(id)
      message.success('Análisis duplicado')
      cargar()
    } catch (err) {
      message.error(err.message)
    }
  }

  const borrar = (item) => {
    modal.confirm({
      title: `¿Borrar «${item.nombre}»?`,
      content: item.propio === false
        ? `Es de ${item.autor || 'otra persona'}: lo borras como administrador. Se borrará entero, también para su autor y de la biblioteca. No se puede deshacer.`
        : 'Se borrará el análisis completo. No se puede deshacer.',
      okText: 'Borrar',
      okButtonProps: { danger: true },
      cancelText: 'Cancelar',
      onOk: async () => {
        try {
          await api.borrar(item.id)
          message.success('Análisis borrado')
          cargar()
        } catch (err) {
          message.error(err.message)
        }
      }
    })
  }

  const columnasTodas = [
    {
      title: 'Proceso',
      key: 'nombre',
      render: (_v, r) => (
        <div className="cell-stack">
          <span className="cell-title">{r.nombre} {r.publicado && <Tooltip title="Publicado en la biblioteca"><ShareAltOutlined className="bib-publicado" /></Tooltip>}</span>
          <span className="cell-sub">{[r.area, r.funcion].filter(Boolean).join(' · ') || 'Sin datos todavía'}</span>
          {deEmpresa && <span className="cell-sub">{r.propio ? 'Tuyo' : r.autor}</span>}
        </div>
      )
    },
    {
      title: 'Avance',
      key: 'avance',
      width: 160,
      render: (_v, r) => (
        <div className="avance">
          {PASOS_IA.map(p => {
            const s = r.pasos?.[p]
            const cls = !s ? '' : s.desactualizado ? 'desact' : s.aprobado ? 'ok' : 'hecho'
            return <span key={p} className={`avance-punto ${cls}`} title={p} />
          })}
        </div>
      )
    },
    {
      title: 'Estado',
      dataIndex: 'estado',
      key: 'estado',
      width: 120,
      render: v => <Tag color={ESTADO[v]?.color}>{ESTADO[v]?.label || v}</Tag>
    },
    {
      title: 'Actualizado',
      dataIndex: 'actualizado',
      key: 'actualizado',
      width: 160,
      render: v => <span className="cell-muted">{new Date(v).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}</span>
    },
    {
      title: '',
      key: 'acciones',
      width: 100,
      render: (_v, r) => (
        <span onClick={e => e.stopPropagation()} style={{ display: 'inline-flex', gap: 2 }}>
          <Tooltip title="Duplicar en mis análisis"><Button type="text" icon={<CopyOutlined />} onClick={() => duplicar(r.id)} aria-label="Duplicar" /></Tooltip>
          {(r.propio !== false || esAdmin) && <Tooltip title="Borrar"><Button type="text" danger icon={<DeleteOutlined />} onClick={() => borrar(r)} aria-label="Borrar" /></Tooltip>}
        </span>
      )
    }
  ]

  const columnas = herramienta ? columnasTodas.filter(c => c.key !== 'avance') : columnasTodas

  return (
    <div className="expedientes">
      <div className="header-main">
        <div>
          <h1 className="header-title">{herramienta ? herramienta.titulo : deEmpresa ? `Análisis completos de ${empresa?.nombre || 'la empresa'}` : 'Mis análisis completos'}</h1>
          <p className="header-subtitle">
            {herramienta ? herramienta.descripcion : 'Análisis de principio a fin: capturar, diagnosticar, optimizar, controlar y salidas.'}
          </p>
        </div>
        <div className="header-actions" style={{ display: 'flex', gap: 8 }}>
          <Button icon={<ExperimentOutlined />} onClick={crearEjemplo} loading={creandoEjemplo}>Crear ejemplo</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={crear} loading={creando}>{herramienta ? 'Nueva consulta' : 'Nuevo análisis'}</Button>
        </div>
      </div>

      {herramienta && <h2 className="home-section-title" style={{ marginBottom: 12 }}>{deEmpresa ? 'Historial de la empresa' : 'Tu historial'} · {items.length} {items.length === 1 ? 'consulta' : 'consultas'}</h2>}

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
        <Input
          prefix={<SearchOutlined />}
          placeholder={deEmpresa ? 'Buscar por proceso, área, función o autor' : 'Buscar por proceso, área o función'}
          value={q}
          onChange={e => setQ(e.target.value)}
          allowClear
          style={{ maxWidth: 380 }}
        />
        {esAdmin && (
          <Tooltip title="Como administrador puedes ver y editar los análisis de todas las personas de la empresa.">
            <Segmented value={alcance} onChange={setAlcance} options={[{ label: 'Míos', value: 'mios' }, { label: 'Toda la empresa', value: 'empresa' }]} />
          </Tooltip>
        )}
      </div>

      <Table
        rowKey="id"
        loading={cargando}
        dataSource={filtrados}
        columns={columnas}
        pagination={{ pageSize: 20, hideOnSinglePage: true }}
        onRow={r => ({ onClick: () => navigate(rutaDe(r), { state: { tipo: r.tipo, desde: deEmpresa ? 'empresa' : undefined } }), style: { cursor: 'pointer' } })}
        locale={{ emptyText: <Empty description={q ? 'Nada coincide con la búsqueda' : herramienta ? 'Todavía no has usado esta herramienta' : 'Todavía no tienes análisis'} /> }}
      />
    </div>
  )
}
