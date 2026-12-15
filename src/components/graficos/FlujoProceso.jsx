// Mapa interactivo del flujo de trabajo: un carril por rol, un nodo por paso.
// Zoom y desplazamiento con React Flow; clic en un paso para ver su detalle.
import { useMemo, useState } from 'react'
import { ReactFlow, Controls, Handle, Position, MarkerType } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Segmented, Switch, Tag } from 'antd'
import { BranchesOutlined, RobotOutlined, ThunderboltOutlined, ClockCircleOutlined, CloseOutlined } from '@ant-design/icons'
import { COLOR_CAMBIO, ETIQUETA_CAMBIO, fmtMin, indicePorPaso, mapaColoresRol, num, sumaTiempos } from './datos'

const NODO_W = 210
const NODO_H = 96
// Horizontal: un carril (fila) por rol y los pasos avanzan hacia la derecha
const HUECO = 56
const CARRIL_H = 136
const ETIQUETA_W = 150
// Vertical: una columna por rol y los pasos avanzan hacia abajo (cabe mejor en una página A4)
const COL_W = 236
const CAB_H = 44
const FILA_H = 128

function NodoPaso({ data }) {
  const { p, color, modo, mejoras, ia, eliminado, atenuado, seleccionado, vertical } = data
  const borde = modo === 'futuro' ? COLOR_CAMBIO[p.cambio] || 'var(--border-default)' : color
  return (
    <div
      className={`flujo-nodo ${eliminado ? 'eliminado' : ''} ${atenuado ? 'atenuado' : ''} ${seleccionado ? 'seleccionado' : ''} ${p.decision ? 'decision' : ''}`}
      style={{ '--nodo-color': color, '--nodo-borde': borde, width: NODO_W, height: NODO_H }}
    >
      <Handle type="target" position={vertical ? Position.Top : Position.Left} className="flujo-handle" />
      <div className="flujo-nodo-cab">
        <span className="flujo-nodo-n">{p.n}</span>
        {p.decision && <span className="flujo-chip" title="Punto de decisión"><BranchesOutlined /> Decisión</span>}
        {modo === 'futuro' && p.cambio && p.cambio !== 'igual' && (
          <span className="flujo-chip" style={{ color: COLOR_CAMBIO[p.cambio] }}>{ETIQUETA_CAMBIO[p.cambio]}</span>
        )}
        <span className="flujo-nodo-t"><ClockCircleOutlined /> {fmtMin(p.tiempo_min)}</span>
      </div>
      <div className="flujo-nodo-accion">{p.accion}</div>
      <div className="flujo-nodo-pie">
        {p.sistema && <span className="flujo-sistema">{p.sistema}</span>}
        {modo === 'futuro' && p.automatizable && <span className="flujo-chip auto" title={p.herramienta || 'Automatizable'}><ThunderboltOutlined /> Auto</span>}
        {ia?.length > 0 && <span className="flujo-chip ia" title={ia.map(x => x.titulo).join(' · ')}><RobotOutlined /> IA</span>}
        {mejoras?.map(m => <span key={m.id} className="flujo-chip mejora" title={m.descripcion}>{m.id}</span>)}
      </div>
      <Handle type="source" position={vertical ? Position.Bottom : Position.Right} className="flujo-handle" />
    </div>
  )
}

function NodoCarril({ data }) {
  if (data.vertical) {
    return (
      <div className={`flujo-carril vertical ${data.alt ? 'alt' : ''}`} style={{ width: COL_W, height: data.h, '--carril-color': data.color }}>
        <div className="flujo-carril-rol" style={{ height: CAB_H }}>
          <span className="flujo-carril-punto" />
          <span>{data.rol}</span>
        </div>
      </div>
    )
  }
  return (
    <div className={`flujo-carril ${data.alt ? 'alt' : ''}`} style={{ width: data.w, height: CARRIL_H, '--carril-color': data.color }}>
      <div className="flujo-carril-rol" style={{ width: ETIQUETA_W }}>
        <span className="flujo-carril-punto" />
        <span>{data.rol}</span>
      </div>
    </div>
  )
}

const TIPOS_NODO = { paso: NodoPaso, carril: NodoCarril }

// Tamaño total del diagrama (lo usa también la exportación a Word)
export function medidasFlujo(pasos = [], vertical = false) {
  const roles = new Set(pasos.map(p => p.rol || 'Sin rol')).size || 1
  return vertical
    ? { ancho: roles * COL_W, alto: CAB_H + 12 + pasos.length * FILA_H }
    : { ancho: ETIQUETA_W + pasos.length * (NODO_W + HUECO) + 24, alto: roles * CARRIL_H }
}

function construir({ pasos, modo, colores, mejorasPorPaso, iaPorPaso, eliminados, verExtra, sel, vertical, estatico }) {
  const roles = []
  pasos.forEach(p => { const r = p.rol || 'Sin rol'; if (!roles.includes(r)) roles.push(r) })
  const { ancho, alto } = medidasFlujo(pasos, vertical)

  const carriles = roles.map((rol, i) => ({
    id: `carril-${i}`,
    type: 'carril',
    position: vertical ? { x: i * COL_W, y: 0 } : { x: 0, y: i * CARRIL_H },
    data: { rol, color: colores[rol], alt: i % 2 === 1, w: ancho, h: alto, vertical },
    draggable: false,
    selectable: false,
    focusable: false,
    zIndex: -1,
    width: vertical ? COL_W : ancho,
    height: vertical ? alto : CARRIL_H
  }))

  const nodos = pasos.map((p, i) => {
    const rol = p.rol || 'Sin rol'
    const carril = roles.indexOf(rol)
    const ia = modo === 'futuro' ? iaPorPaso[p.n] : null
    const esEliminado = modo === 'actual' && verExtra && eliminados.has(p.n)
    const atenuado = modo === 'futuro' && verExtra && !estatico && !ia?.length && !p.automatizable
    return {
      id: `p-${p.n}-${i}`,
      type: 'paso',
      position: vertical
        ? { x: carril * COL_W + (COL_W - NODO_W) / 2, y: CAB_H + 12 + i * FILA_H }
        : { x: ETIQUETA_W + 12 + i * (NODO_W + HUECO), y: carril * CARRIL_H + (CARRIL_H - NODO_H) / 2 },
      data: {
        p,
        modo,
        vertical,
        color: colores[rol],
        mejoras: modo === 'actual' && verExtra ? mejorasPorPaso[p.n] : null,
        ia,
        eliminado: esEliminado,
        atenuado,
        seleccionado: sel === `p-${p.n}-${i}`
      },
      draggable: false,
      width: NODO_W,
      height: NODO_H
    }
  })

  const aristas = nodos.slice(1).map((n, i) => ({
    id: `e-${i}`,
    source: nodos[i].id,
    target: n.id,
    type: 'smoothstep',
    animated: !estatico && modo === 'futuro' && !!n.data.p.automatizable,
    markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16, color: 'var(--viz-flecha)' },
    style: { stroke: 'var(--viz-flecha)', strokeWidth: 1.5 }
  }))

  return { nodes: [...carriles, ...nodos], edges: aristas, ancho, alto }
}

function Detalle({ nodo, modo, mejorasPorPaso, iaPorPaso, eliminados, motivosEliminado, onCerrar }) {
  const p = nodo.data.p
  const mejoras = modo === 'actual' ? mejorasPorPaso[p.n] || [] : []
  const ia = modo === 'futuro' ? iaPorPaso[p.n] || [] : []
  return (
    <div className="flujo-detalle" style={{ '--nodo-color': nodo.data.color }}>
      <div className="flujo-detalle-cab">
        <div>
          <div className="flujo-detalle-n">Paso {p.n} · {p.rol}</div>
          <div className="flujo-detalle-accion">{p.accion}</div>
        </div>
        <button type="button" className="flujo-detalle-cerrar" onClick={onCerrar} aria-label="Cerrar detalle"><CloseOutlined /></button>
      </div>
      <div className="flujo-detalle-datos">
        <span><b>Sistema:</b> {p.sistema || '—'}</span>
        <span><b>Tiempo:</b> {fmtMin(p.tiempo_min)}</span>
        {modo === 'actual' && p.entrada && <span><b>Entrada:</b> {p.entrada}</span>}
        {modo === 'actual' && p.salida && <span><b>Salida:</b> {p.salida}</span>}
        {modo === 'futuro' && <span><b>Cambio:</b> {ETIQUETA_CAMBIO[p.cambio] || '—'}</span>}
        {modo === 'futuro' && p.automatizable && <span><b>Automatizable con:</b> {p.herramienta || 'sin indicar'}</span>}
      </div>
      {modo === 'actual' && eliminados.has(p.n) && (
        <div className="flujo-detalle-aviso">Se elimina en el proceso optimizado: {motivosEliminado[p.n]}</div>
      )}
      {mejoras.length > 0 && (
        <div className="flujo-detalle-lista">
          <div className="flujo-detalle-sub">Mejoras que afectan a este paso</div>
          {mejoras.map(m => <div key={m.id}><Tag>{m.id}</Tag>{m.descripcion} <span className="flujo-detalle-muted">· {m.beneficio}</span></div>)}
        </div>
      )}
      {ia.length > 0 && (
        <div className="flujo-detalle-lista">
          <div className="flujo-detalle-sub">Oportunidades de IA en este paso</div>
          {ia.map(o => (
            <div key={o.id}>
              <Tag className="tag-ia">{o.id}</Tag><b>{o.titulo}</b> · {o.herramienta}
              <div className="flujo-detalle-muted">{o.que_hace}{num(o.ahorro_min) !== null ? ` Ahorro estimado: ${fmtMin(o.ahorro_min)} por ejecución.` : ''}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// `estatico`: sin controles ni interacción y a tamaño real, para capturarlo como imagen (Word)
export default function FlujoProceso({ actual, futuro, mejoras = [], oportunidadesIA = [], pasosEliminados = [], vistaInicial, orientacion, estatico = false }) {
  const tieneActual = (actual || []).length > 0
  const tieneFuturo = (futuro || []).length > 0
  const [modo, setModo] = useState(vistaInicial || (tieneFuturo ? 'futuro' : 'actual'))
  const [verExtra, setVerExtra] = useState(true)
  const [sel, setSel] = useState(null)
  const [orient, setOrient] = useState(orientacion || 'horizontal')
  const vertical = (estatico ? orientacion : orient) === 'vertical'

  const colores = useMemo(() => mapaColoresRol(actual || [], futuro || []), [actual, futuro])
  const mejorasPorPaso = useMemo(() => indicePorPaso(mejoras, 'pasos_afectados'), [mejoras])
  const iaPorPaso = useMemo(() => indicePorPaso(oportunidadesIA, 'pasos'), [oportunidadesIA])
  const eliminados = useMemo(() => new Set(pasosEliminados.map(p => p.paso_actual)), [pasosEliminados])
  const motivosEliminado = useMemo(() => Object.fromEntries(pasosEliminados.map(p => [p.paso_actual, p.motivo])), [pasosEliminados])

  const modoReal = modo === 'futuro' && !tieneFuturo ? 'actual' : modo === 'actual' && !tieneActual ? 'futuro' : modo
  const pasos = (modoReal === 'futuro' ? futuro : actual) || []

  const { nodes, edges, ancho, alto } = useMemo(
    () => construir({ pasos, modo: modoReal, colores, mejorasPorPaso, iaPorPaso, eliminados, verExtra, sel, vertical, estatico }),
    [pasos, modoReal, colores, mejorasPorPaso, iaPorPaso, eliminados, verExtra, sel, vertical, estatico]
  )

  if (!pasos.length) return null

  if (estatico) {
    return (
      <div className="flujo-lienzo estatico" style={{ width: ancho, height: alto }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={TIPOS_NODO}
          defaultViewport={{ x: 0, y: 0, zoom: 1 }}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: true }}
        />
      </div>
    )
  }

  const nodoSel = nodes.find(n => n.id === sel)
  const total = sumaTiempos(pasos)
  const hayExtraActual = mejoras.length > 0 || eliminados.size > 0
  const hayExtraFuturo = oportunidadesIA.length > 0 || pasos.some(p => p.automatizable)

  return (
    <div className="flujo">
      <div className="flujo-barra">
        {tieneActual && tieneFuturo ? (
          <Segmented
            size="small"
            value={modoReal}
            onChange={v => { setModo(v); setSel(null) }}
            options={[{ label: 'Proceso actual', value: 'actual' }, { label: 'Proceso optimizado', value: 'futuro' }]}
          />
        ) : <span className="flujo-titulo">{modoReal === 'futuro' ? 'Proceso optimizado' : 'Proceso actual'}</span>}
        <span className="flujo-resumen">{pasos.length} pasos{total ? ` · ${fmtMin(total)} por ejecución` : ''}</span>
        <Segmented
          size="small"
          value={orient}
          onChange={v => setOrient(v)}
          options={[{ label: 'Horizontal', value: 'horizontal' }, { label: 'Vertical', value: 'vertical' }]}
        />
        {modoReal === 'actual' && hayExtraActual && (
          <label className="flujo-opcion"><Switch size="small" checked={verExtra} onChange={setVerExtra} /> Ver mejoras y pasos que se eliminan</label>
        )}
        {modoReal === 'futuro' && hayExtraFuturo && (
          <label className="flujo-opcion"><Switch size="small" checked={verExtra} onChange={setVerExtra} /> Resaltar IA y automatización</label>
        )}
      </div>

      <div className="flujo-lienzo" style={{ height: Math.max(260, Math.min(alto + 40, vertical ? 640 : 560)) }}>
        <ReactFlow
          key={`${modoReal}-${vertical ? 'v' : 'h'}`}
          nodes={nodes}
          edges={edges}
          nodeTypes={TIPOS_NODO}
          fitView
          fitViewOptions={{ padding: 0.08, maxZoom: 1 }}
          minZoom={0.25}
          maxZoom={1.6}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          zoomOnScroll={false}
          zoomOnDoubleClick={false}
          preventScrolling={false}
          onNodeClick={(_e, n) => n.type === 'paso' && setSel(s => (s === n.id ? null : n.id))}
          onPaneClick={() => setSel(null)}
        >
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
      </div>

      <div className="flujo-leyenda">
        <span>Arrastra para moverte · usa + y − para el zoom · haz clic en un paso para ver el detalle.</span>
        {modoReal === 'futuro' && (
          <span className="flujo-leyenda-items">
            {Object.entries(ETIQUETA_CAMBIO).map(([k, v]) => <span key={k}><i style={{ background: COLOR_CAMBIO[k] }} />{v}</span>)}
            <span><i className="ia" />IA</span>
          </span>
        )}
      </div>

      {nodoSel && (
        <Detalle nodo={nodoSel} modo={modoReal} mejorasPorPaso={mejorasPorPaso} iaPorPaso={iaPorPaso}
          eliminados={eliminados} motivosEliminado={motivosEliminado} onCerrar={() => setSel(null)} />
      )}
    </div>
  )
}
