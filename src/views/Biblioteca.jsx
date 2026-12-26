// Biblioteca de procesos: todos los análisis completos visibles (los tuyos y los publicados por otros)
// con un panel de dirección, patrones que se repiten entre áreas y comparación de procesos.
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as AntdApp, Button, Empty, Input, Modal, Segmented, Select, Spin, Table, Tag, Tooltip } from 'antd'
import { SearchOutlined, SwapOutlined, GlobalOutlined, RobotOutlined, ShareAltOutlined } from '@ant-design/icons'
import { api } from '../services/api'
import { Panel, Barras, Kpis, Leyenda, CausasPorCapa } from '../components/graficos/Graficos'
import { colorSerie, fmtMin, num, TIPO_IA } from '../components/graficos/datos'
import { empresaActiva, textoRequiereMatriz } from '../config/empresaActiva'
import '../styles/graficos.css'
import '../styles/analizador.css'

const PASOS_IA = ['captura', 'diagnostico', 'optimizacion', 'control', 'sop', 'informe']
const ESTADO = { borrador: 'Borrador', en_curso: 'En curso', completado: 'Completado' }
const ALERTAS = {
  dependencia_persona: 'Depende de una persona',
  decision_mal_ubicada: 'Decisión mal ubicada',
  paso_innecesario: 'Paso innecesario',
  sin_dueno: 'Sin dueño claro',
  otro: 'Otras señales'
}
const MAX_COMPARAR = 4

const nf = new Intl.NumberFormat('es-ES')
const fmtHoras = (v) => (num(v) === null ? '—' : `${nf.format(Math.round(v))} h/año`)
const reduccion = (p) => (p.tAntes && p.tDespues !== null ? Math.round((1 - p.tDespues / p.tAntes) * 100) : null)
const nombreAutor = (email = '') => email.split('@')[0]
const hacerYa = (a) => a.impacto === 'alto' && a.esfuerzo !== 'alto'

// Agrupa elementos por clave y cuenta en cuántos procesos distintos aparece cada uno
function porProceso(items, claves) {
  const m = new Map()
  items.forEach(p => claves(p).forEach(k => {
    if (!m.has(k)) m.set(k, new Map())
    m.get(k).set(p.id, p.nombre)
  }))
  return [...m.entries()].map(([k, porId]) => ({ k, procesos: [...porId.values()] })).sort((a, b) => b.procesos.length - a.procesos.length)
}

const Lista = ({ items }) => <ul className="viz-tip-lista">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>

function Avance({ pasos }) {
  return (
    <div className="avance">
      {PASOS_IA.map(k => {
        const s = pasos?.[k]
        const cls = !s ? '' : s.desactualizado ? 'desact' : s.aprobado ? 'ok' : 'hecho'
        return <span key={k} className={`avance-punto ${cls}`} title={k} />
      })}
    </div>
  )
}

export default function Biblioteca() {
  const { message } = AntdApp.useApp()
  const [items, setItems] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    api.biblioteca()
      .then(setItems)
      .catch(err => message.error(`No se pudo cargar la biblioteca: ${err.message}`))
      .finally(() => setCargando(false))
  }, [message])

  if (cargando) return <div className="flex-center" style={{ minHeight: 300 }}><Spin size="large" /></div>
  return <PanelBiblioteca items={items} />
}

export function PanelBiblioteca({ items }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [area, setArea] = useState(null)
  const [funcion, setFuncion] = useState(null)
  const [ambito, setAmbito] = useState('todos')
  const [agrupar, setAgrupar] = useState('funcion')
  const [pestana, setPestana] = useState('ya')
  const [seleccion, setSeleccion] = useState([])
  const [comparando, setComparando] = useState(false)

  const opciones = (campo) => [...new Set(items.map(i => i[campo]).filter(Boolean))].sort().map(v => ({ label: v, value: v }))

  const visibles = useMemo(() => {
    const t = q.trim().toLowerCase()
    return items.filter(i =>
      (!area || i.area === area) &&
      (!funcion || i.funcion === funcion) &&
      (ambito === 'todos' || (ambito === 'mios' ? i.propio : !i.propio)) &&
      (!t || [i.nombre, i.area, i.funcion, i.autor, i.resumen].some(v => (v || '').toLowerCase().includes(t)))
    )
  }, [items, q, area, funcion, ambito])

  // ---- Cifras agregadas ----
  const ag = useMemo(() => {
    const v = visibles
    const conHoras = v.filter(p => num(p.horasAnio) !== null)
    const reducciones = v.map(reduccion).filter(r => r !== null)
    const mejoras = v.flatMap(p => p.mejoras.map(m => ({ ...m, proceso: p.nombre, pid: p.id })))
    const ia = v.flatMap(p => p.ia.map(o => ({ ...o, proceso: p.nombre, pid: p.id })))
    const acciones = v.flatMap(p => p.acciones.map(a => ({ ...a, proceso: p.nombre, pid: p.id })))
    return {
      horas: conHoras.reduce((s, p) => s + p.horasAnio, 0),
      conHoras: conHoras.length,
      reduccionMedia: reducciones.length ? Math.round(reducciones.reduce((s, r) => s + r, 0) / reducciones.length) : null,
      mejoras,
      ia,
      acciones,
      causas: v.flatMap(p => p.causas.map(c => ({ ...c, causa: `${c.causa} (${p.nombre})` }))),
      conOptimizacion: v.filter(p => p.pasos?.optimizacion).length,
      publicados: v.filter(p => p.publicado).length
    }
  }, [visibles])

  const kpis = [
    { label: 'Procesos', valor: visibles.length, sub: `${ag.conOptimizacion} con optimización · ${ag.publicados} publicados` },
    { label: 'Tiempo liberable', valor: ag.conHoras ? fmtHoras(ag.horas) : '—', sub: ag.conHoras ? `Estimado con ${ag.conHoras} proceso${ag.conHoras === 1 ? '' : 's'}` : 'Falta frecuencia u optimización', tono: ag.horas ? 'bien' : undefined },
    ag.reduccionMedia !== null && { label: 'Reducción media de tiempo', valor: `${ag.reduccionMedia} %`, sub: 'Por ejecución', tono: ag.reduccionMedia > 0 ? 'bien' : undefined },
    { label: 'Acciones para hacer ya', valor: ag.acciones.filter(hacerYa).length, sub: 'Impacto alto, esfuerzo bajo o medio' },
    { label: 'Mejoras', valor: ag.mejoras.length, sub: `${ag.mejoras.filter(m => m.tipo === 'rapida').length} rápidas · ${ag.mejoras.filter(m => m.emea).length} requieren ${empresaActiva().matriz || 'aprobación externa'}` },
    { label: 'Oportunidades de IA', valor: ag.ia.length, sub: `${ag.ia.filter(o => o.disponibilidad === 'aprobada').length} con herramienta aprobada`, tono: 'ia' }
  ]

  // ---- Gráficos ----
  const tiempoPorGrupo = useMemo(() => {
    const g = {}
    visibles.filter(p => num(p.horasAnio) !== null).forEach(p => {
      const k = p[agrupar] || 'Sin indicar'
      g[k] = g[k] || { valor: 0, procesos: [] }
      g[k].valor += p.horasAnio
      g[k].procesos.push(`${p.nombre}: ${fmtHoras(p.horasAnio)}`)
    })
    return Object.entries(g).sort((a, b) => b[1].valor - a[1].valor).map(([k, d], i) => ({
      key: k, label: k, valor: d.valor, color: colorSerie(i), sub: `${d.procesos.length} proceso${d.procesos.length === 1 ? '' : 's'}`, detalle: <Lista items={d.procesos} />
    }))
  }, [visibles, agrupar])

  const sistemas = useMemo(() => porProceso(visibles, p => p.sistemas).slice(0, 10).map((s, i) => ({
    key: s.k, label: s.k, valor: s.procesos.length, color: s.procesos.length > 1 ? colorSerie(i) : 'var(--viz-igual)', detalle: <Lista items={s.procesos} />
  })), [visibles])

  const alertas = useMemo(() => porProceso(visibles, p => [...new Set(p.alertas)]).map((a, i) => ({
    key: a.k, label: ALERTAS[a.k] || a.k, valor: a.procesos.length, color: colorSerie(i + 2), detalle: <Lista items={a.procesos} />
  })), [visibles])

  const herramientasIA = useMemo(() => {
    const g = {}
    ag.ia.forEach(o => {
      const k = o.herramienta || 'Sin indicar'
      g[k] = g[k] || { n: 0, ahorro: 0, aprobada: o.disponibilidad === 'aprobada', casos: [] }
      g[k].n += 1
      g[k].ahorro += num(o.ahorro_min) || 0
      g[k].casos.push(`${o.titulo} (${o.proceso})`)
    })
    return Object.entries(g).sort((a, b) => b[1].n - a[1].n).map(([k, d]) => ({
      key: k, label: k, valor: d.n, color: d.aprobada ? 'var(--viz-ia)' : 'var(--viz-antes)',
      sub: d.ahorro ? `hasta ${fmtMin(d.ahorro)}/ejecución` : undefined, detalle: <Lista items={d.casos} />
    }))
  }, [ag.ia])

  const estados = useMemo(() => Object.entries(ESTADO).map(([k, label], i) => {
    const lista = visibles.filter(p => p.estado === k)
    return { key: k, label, valor: lista.length, color: colorSerie(i * 2), detalle: lista.length ? <Lista items={lista.map(p => p.nombre)} /> : 'Ninguno' }
  }), [visibles])

  // ---- Acciones de toda la organización ----
  // Los publicados se abren en el editor también para quien no es su autor
  const abrir = (p) => navigate(`/expedientes/${p.id}`, { state: { desde: 'biblioteca' } })
  const porId = Object.fromEntries(items.map(p => [p.id, p]))
  const colProceso = { title: 'Proceso', dataIndex: 'proceso', key: 'proceso', width: 220, render: (v, r) => <button type="button" className="btn-link" onClick={() => abrir(porId[r.pid])}>{v}</button> }
  const nivel = v => v ? <Tag>{v}</Tag> : '—'
  const tablas = {
    ya: {
      datos: ag.acciones.filter(hacerYa),
      columnas: [colProceso, { title: 'Acción', dataIndex: 'accion', key: 'accion' }, { title: 'Responsable', dataIndex: 'responsable', key: 'resp', width: 180 }, { title: 'Esfuerzo', dataIndex: 'esfuerzo', key: 'esf', width: 100, render: nivel }],
      vacio: 'No hay acciones de impacto alto y esfuerzo bajo o medio.'
    },
    rapidas: {
      datos: ag.mejoras.filter(m => m.tipo === 'rapida'),
      columnas: [colProceso, { title: 'Mejora', dataIndex: 'descripcion', key: 'd' }, { title: 'Plazo', dataIndex: 'plazo', key: 'p', width: 130 }, { title: 'Esfuerzo', dataIndex: 'esfuerzo', key: 'e', width: 100, render: nivel }, { title: '', dataIndex: 'emea', key: 'emea', width: 50, render: v => v ? <Tooltip title={textoRequiereMatriz()}><GlobalOutlined /></Tooltip> : null }],
      vacio: 'No hay mejoras rápidas.'
    },
    ia: {
      datos: ag.ia,
      columnas: [colProceso, { title: 'Caso de uso', dataIndex: 'titulo', key: 't', render: (v, r) => <span>{v}<span className="cell-sub"> · {TIPO_IA[r.tipo] || r.tipo}</span></span> }, { title: 'Herramienta', dataIndex: 'herramienta', key: 'h', width: 170 }, { title: 'Ahorro', dataIndex: 'ahorro_min', key: 'a', width: 110, render: v => num(v) === null ? '—' : `${fmtMin(v)}/ejec.` }, { title: 'Estado', dataIndex: 'disponibilidad', key: 'd', width: 160, render: v => v === 'aprobada' ? <Tag className="tag-ia">Aprobada</Tag> : <Tag color="orange">Requiere aprobación</Tag> }],
      vacio: 'No hay oportunidades de IA.'
    }
  }
  const tabla = tablas[pestana]

  // ---- Tabla de procesos ----
  const columnas = [
    {
      title: 'Proceso', key: 'nombre',
      render: (_v, r) => (
        <div className="cell-stack">
          <span className="cell-title">{r.nombre} {r.publicado && <Tooltip title="Publicado en la biblioteca"><ShareAltOutlined className="bib-publicado" /></Tooltip>}</span>
          <span className="cell-sub">{[r.area, r.funcion, r.pais].filter(Boolean).join(' · ') || 'Sin datos'}</span>
        </div>
      )
    },
    { title: 'Autor', dataIndex: 'autor', key: 'autor', width: 140, render: (v, r) => r.propio ? <Tag>Tú</Tag> : <span className="cell-muted" title={v}>{nombreAutor(v)}</span> },
    { title: 'Avance', key: 'avance', width: 130, render: (_v, r) => <Avance pasos={r.pasos} /> },
    {
      title: 'Tiempo por ejecución', key: 'tiempo', width: 190,
      sorter: (a, b) => (reduccion(a) ?? -1) - (reduccion(b) ?? -1),
      render: (_v, r) => r.tAntes === null ? <span className="cell-muted">—</span> : (
        <span>{fmtMin(r.tAntes)}{r.tDespues !== null && <> → {fmtMin(r.tDespues)} {reduccion(r) > 0 && <b className="bib-delta">−{reduccion(r)} %</b>}</>}</span>
      )
    },
    { title: 'Horas/año', dataIndex: 'horasAnio', key: 'horas', width: 120, sorter: (a, b) => (a.horasAnio ?? -1) - (b.horasAnio ?? -1), render: (v, r) => <Tooltip title={r.ejecucionesAnio ? `${nf.format(r.ejecucionesAnio)} ejecuciones al año (${r.volumen || r.frecuencia})` : 'Sin frecuencia'}>{fmtHoras(v)}</Tooltip> },
    { title: 'Mejoras', key: 'mejoras', width: 90, render: (_v, r) => r.mejoras.length || '—' },
    { title: 'IA', key: 'ia', width: 70, render: (_v, r) => r.ia.length ? <span className="bib-ia"><RobotOutlined /> {r.ia.length}</span> : '—' }
  ]

  const comparados = seleccion.map(id => porId[id]).filter(Boolean)

  return (
    <div className="biblioteca">
      <div className="header-main">
        <div>
          <h1 className="header-title">Biblioteca de procesos</h1>
          <p className="header-subtitle">Tus análisis completos y los que otras personas han publicado. Las cifras son estimaciones de la IA.</p>
        </div>
      </div>

      {!items.length ? (
        <Empty description={<span>Todavía no hay análisis en la biblioteca.<br />Abre un análisis completo y activa «Publicar en la biblioteca» para compartirlo.</span>} />
      ) : (
        <>
          <div className="bib-filtros">
            <Input prefix={<SearchOutlined />} placeholder="Buscar proceso, área o autor" value={q} onChange={e => setQ(e.target.value)} allowClear style={{ maxWidth: 300 }} />
            <Select placeholder="Área" allowClear value={area} onChange={setArea} options={opciones('area')} style={{ minWidth: 160 }} />
            <Select placeholder="Función" allowClear value={funcion} onChange={setFuncion} options={opciones('funcion')} style={{ minWidth: 200 }} />
            <Segmented value={ambito} onChange={setAmbito} options={[{ label: 'Todos', value: 'todos' }, { label: 'Míos', value: 'mios' }, { label: 'De otros', value: 'otros' }]} />
          </div>

          {!visibles.length ? <Empty description="Ningún análisis coincide con los filtros" /> : (
            <div className="vision">
              <Kpis items={kpis} />

              <div className="viz-rejilla">
                <Panel
                  titulo="Tiempo liberable al año"
                  sub="Minutos ahorrados por ejecución × ejecuciones al año."
                  ayuda="Las ejecuciones salen del volumen o, si no, de la frecuencia."
                  extra={<Segmented size="small" value={agrupar} onChange={setAgrupar} options={[{ label: 'Por función', value: 'funcion' }, { label: 'Por área', value: 'area' }]} />}
                >
                  {tiempoPorGrupo.length ? <Barras items={tiempoPorGrupo} formato={fmtHoras} /> : <p className="cell-muted">Falta la optimización o la frecuencia en los procesos filtrados.</p>}
                </Panel>
                <CausasPorCapa causas={ag.causas} />
              </div>

              <div className="viz-rejilla">
                <Panel titulo="Sistemas que se repiten" sub="En cuántos procesos aparece cada sistema." ayuda="Pasa el ratón para ver los procesos.">
                  {sistemas.length ? <Barras items={sistemas} formato={v => `${v} proceso${v === 1 ? '' : 's'}`} /> : <p className="cell-muted">Sin datos de sistemas.</p>}
                </Panel>
                <Panel titulo="Herramientas de IA propuestas" sub="Casos de uso por herramienta.">
                  {herramientasIA.length ? (
                    <>
                      <Barras items={herramientasIA} formato={v => `${v} caso${v === 1 ? '' : 's'}`} />
                      <Leyenda items={[{ label: 'Herramienta aprobada', color: 'var(--viz-ia)' }, { label: 'Requiere aprobación', color: 'var(--viz-antes)' }]} />
                    </>
                  ) : <p className="cell-muted">Todavía no hay oportunidades de IA.</p>}
                </Panel>
              </div>

              <div className="viz-rejilla">
                <Panel titulo="Señales de alerta que se repiten" sub="Procesos con cada tipo de señal en la captura.">
                  {alertas.length ? <Barras items={alertas} formato={v => `${v} proceso${v === 1 ? '' : 's'}`} /> : <p className="cell-muted">Sin señales de alerta.</p>}
                </Panel>
                <Panel titulo="Avance de los análisis" sub="Estado de los procesos filtrados.">
                  <Barras items={estados} formato={v => `${v}`} max={Math.max(1, visibles.length)} />
                </Panel>
              </div>

              <Panel
                titulo="Acciones en toda la organización"
                extra={<Segmented size="small" value={pestana} onChange={setPestana} options={[
                  { label: `Hacer ya (${tablas.ya.datos.length})`, value: 'ya' },
                  { label: `Mejoras rápidas (${tablas.rapidas.datos.length})`, value: 'rapidas' },
                  { label: `IA (${tablas.ia.datos.length})`, value: 'ia' }
                ]} />}
              >
                <Table size="small" rowKey="_k" dataSource={tabla.datos.map((r, i) => ({ ...r, _k: `${r.pid}-${i}` }))} columns={tabla.columnas} pagination={{ pageSize: 8, hideOnSinglePage: true }} locale={{ emptyText: tabla.vacio }} />
              </Panel>

              <Panel
                titulo={`Procesos (${visibles.length})`}
                ayuda="Marca hasta 4 procesos para compararlos."
                extra={<Button icon={<SwapOutlined />} disabled={comparados.length < 2} onClick={() => setComparando(true)}>Comparar{comparados.length ? ` (${comparados.length})` : ''}</Button>}
              >
                <Table
                  rowKey="id"
                  dataSource={visibles}
                  columns={columnas}
                  pagination={{ pageSize: 15, hideOnSinglePage: true }}
                  rowSelection={{
                    selectedRowKeys: seleccion,
                    onChange: keys => setSeleccion(keys.slice(-MAX_COMPARAR)),
                    hideSelectAll: true
                  }}
                  onRow={r => ({ onClick: e => { if (!e.target.closest('.ant-table-selection-column')) abrir(r) }, style: { cursor: 'pointer' } })}
                />
              </Panel>
            </div>
          )}
        </>
      )}

      <Comparar abierto={comparando} procesos={comparados} onClose={() => setComparando(false)} />
    </div>
  )
}

// ---- Comparación de procesos ----
function Comparar({ abierto, procesos, onClose }) {
  const filas = [
    ['Área · función', p => [p.area, p.funcion].filter(Boolean).join(' · ') || '—'],
    ['Autor', p => p.propio ? 'Tú' : nombreAutor(p.autor)],
    ['Frecuencia', p => [p.frecuencia, p.volumen].filter(Boolean).join(' · ') || '—'],
    ['Pasos', p => p.pasosAntes ? `${p.pasosAntes}${p.pasosDespues ? ` → ${p.pasosDespues}` : ''}` : '—'],
    ['Tiempo por ejecución', p => p.tAntes === null ? '—' : `${fmtMin(p.tAntes)}${p.tDespues !== null ? ` → ${fmtMin(p.tDespues)}` : ''}`],
    ['Reducción', p => reduccion(p) === null ? '—' : `${reduccion(p)} %`],
    ['Horas/año liberables', p => fmtHoras(p.horasAnio)],
    ['Causas', p => {
      if (!p.causas.length) return '—'
      const capas = {}
      p.causas.forEach(c => { capas[c.capa] = (capas[c.capa] || 0) + 1 })
      const top = Object.entries(capas).sort((a, b) => b[1] - a[1])[0]
      return `${p.causas.length} (sobre todo ${top[0]})`
    }],
    ['Mejoras', p => p.mejoras.length ? `${p.mejoras.filter(m => m.tipo === 'rapida').length} rápidas · ${p.mejoras.filter(m => m.tipo !== 'rapida').length} de fondo` : '—'],
    ['Oportunidades de IA', p => p.ia.length ? `${p.ia.length} (${p.ia.filter(o => o.disponibilidad === 'aprobada').length} aprobadas)` : '—'],
    ['Sistemas', p => p.sistemas.join(', ') || '—'],
    ['Resumen', p => p.resumen || '—']
  ]
  const datos = filas.map(([label, f], i) => ({ key: i, label, ...Object.fromEntries(procesos.map(p => [p.id, f(p)])) }))
  const columnas = [
    { title: '', dataIndex: 'label', key: 'label', width: 170, render: v => <b>{v}</b> },
    ...procesos.map(p => ({ title: p.nombre, dataIndex: p.id, key: p.id }))
  ]
  return (
    <Modal open={abierto} onCancel={onClose} footer={null} width={Math.min(1200, 260 + procesos.length * 260)} title="Comparar procesos">
      <Table size="small" pagination={false} dataSource={datos} columns={columnas} className="bib-comparar" />
    </Modal>
  )
}
