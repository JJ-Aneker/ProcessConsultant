import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Input, Table, Tag, Tooltip, App as AntdApp, Empty } from 'antd'
import { PlusOutlined, CopyOutlined, DeleteOutlined, SearchOutlined, ExperimentOutlined, ShareAltOutlined } from '@ant-design/icons'
import { api } from '../services/api'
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

  const cargar = async () => {
    setCargando(true)
    try {
      setItems(await api.listar(tipo))
    } catch (err) {
      message.error(`No se pudo cargar la lista: ${err.message}`)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => { cargar() }, [tipo]) // eslint-disable-line react-hooks/exhaustive-deps

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return items
    return items.filter(i => [i.nombre, i.area, i.funcion].some(v => (v || '').toLowerCase().includes(t)))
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
      content: 'Se borrará el análisis completo. No se puede deshacer.',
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
          <Tooltip title="Duplicar"><Button type="text" icon={<CopyOutlined />} onClick={() => duplicar(r.id)} aria-label="Duplicar" /></Tooltip>
          <Tooltip title="Borrar"><Button type="text" danger icon={<DeleteOutlined />} onClick={() => borrar(r)} aria-label="Borrar" /></Tooltip>
        </span>
      )
    }
  ]

  const columnas = herramienta ? columnasTodas.filter(c => c.key !== 'avance') : columnasTodas

  return (
    <div className="expedientes">
      <div className="header-main">
        <div>
          <h1 className="header-title">{herramienta ? herramienta.titulo : 'Mis análisis completos'}</h1>
          <p className="header-subtitle">
            {herramienta ? herramienta.descripcion : 'Análisis de principio a fin: capturar, diagnosticar, optimizar, controlar y salidas.'}
          </p>
        </div>
        <div className="header-actions" style={{ display: 'flex', gap: 8 }}>
          <Button icon={<ExperimentOutlined />} onClick={crearEjemplo} loading={creandoEjemplo}>Crear ejemplo</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={crear} loading={creando}>{herramienta ? 'Nueva consulta' : 'Nuevo análisis'}</Button>
        </div>
      </div>

      {herramienta && <h2 className="home-section-title" style={{ marginBottom: 12 }}>Tu historial · {items.length} {items.length === 1 ? 'consulta' : 'consultas'}</h2>}

      <Input
        prefix={<SearchOutlined />}
        placeholder="Buscar por proceso, área o función"
        value={q}
        onChange={e => setQ(e.target.value)}
        allowClear
        style={{ maxWidth: 380, marginBottom: 16 }}
      />

      <Table
        rowKey="id"
        loading={cargando}
        dataSource={filtrados}
        columns={columnas}
        pagination={{ pageSize: 20, hideOnSinglePage: true }}
        onRow={r => ({ onClick: () => navigate(rutaDe(r), { state: { tipo: r.tipo } }), style: { cursor: 'pointer' } })}
        locale={{ emptyText: <Empty description={q ? 'Nada coincide con la búsqueda' : herramienta ? 'Todavía no has usado esta herramienta' : 'Todavía no tienes análisis'} /> }}
      />
    </div>
  )
}
