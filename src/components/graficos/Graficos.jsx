// Gráficos interactivos en HTML/CSS. Los colores salen de las variables --viz-* (design-tokens.css).
import { useMemo, useState } from 'react'
import { Segmented, Tooltip, Tag } from 'antd'
import { RobotOutlined, GlobalOutlined } from '@ant-design/icons'
import { colorSerie, fmtMin, num, pct, sumaTiempos, hayTiempos, TIPO_IA } from './datos'
import { textoRequiereMatriz } from '../../config/empresaActiva'

// ---------- Contenedor ----------
// `ayuda`: instrucciones de uso (se ocultan al capturar el gráfico para Word)
export function Panel({ titulo, sub, ayuda, extra, children, className = '' }) {
  return (
    <div className={`viz-panel ${className}`}>
      {(titulo || extra) && (
        <div className="viz-panel-cab">
          <div>
            {titulo && <div className="viz-panel-titulo">{titulo}</div>}
            {(sub || ayuda) && <div className="viz-panel-sub">{sub}{sub && ayuda ? ' ' : ''}{ayuda && <span className="viz-ayuda">{ayuda}</span>}</div>}
          </div>
          {extra}
        </div>
      )}
      {children}
    </div>
  )
}

export function Leyenda({ items }) {
  return (
    <div className="viz-leyenda">
      {items.map(it => (
        <span key={it.label} className={it.off ? 'off' : ''} onClick={it.onClick} role={it.onClick ? 'button' : undefined}>
          <i style={{ background: it.color }} />{it.label}
        </span>
      ))}
    </div>
  )
}

// ---------- Barras horizontales ----------
export function Barras({ items, formato = fmtMin, max, destacar }) {
  const tope = max ?? Math.max(1, ...items.map(i => i.valor || 0))
  const [hover, setHover] = useState(null)
  return (
    <div className="viz-barras">
      {items.map(it => (
        <Tooltip key={it.key} title={it.detalle} placement="topLeft" mouseEnterDelay={0.1}>
          <div
            className={`viz-barra-fila ${hover && hover !== it.key ? 'atenuada' : ''} ${destacar?.(it) ? 'destacada' : ''}`}
            onMouseEnter={() => setHover(it.key)}
            onMouseLeave={() => setHover(null)}
          >
            <div className="viz-barra-label" title={it.label}>{it.label}</div>
            <div className="viz-barra-pista">
              <div className="viz-barra" style={{ width: `${Math.max(1.5, ((it.valor || 0) / tope) * 100)}%`, background: it.color }} />
            </div>
            <div className="viz-barra-valor">{formato(it.valor)}{it.sub ? <span> · {it.sub}</span> : null}</div>
          </div>
        </Tooltip>
      ))}
    </div>
  )
}

// ---------- Tiempo por paso ----------
export function TiempoPorPaso({ pasos = [], colores = {} }) {
  const [orden, setOrden] = useState('proceso')
  if (!hayTiempos(pasos)) return null
  const total = sumaTiempos(pasos)
  const items = pasos.map((p, i) => ({
    key: `${p.n}-${i}`,
    label: `${p.n}. ${p.accion}`,
    valor: num(p.tiempo_min) || 0,
    color: colores[p.rol || 'Sin rol'] || colorSerie(0),
    sub: `${pct(num(p.tiempo_min) || 0, total)} %`,
    detalle: <span><b>{p.rol}</b>{p.sistema ? ` · ${p.sistema}` : ''}<br />{p.accion}</span>
  }))
  const ordenados = orden === 'proceso' ? items : [...items].sort((a, b) => b.valor - a.valor)
  const top = [...items].sort((a, b) => b.valor - a.valor).slice(0, Math.min(3, items.length))
  const topSuma = top.reduce((s, x) => s + x.valor, 0)
  const roles = [...new Set(pasos.map(p => p.rol || 'Sin rol'))]
  return (
    <Panel
      titulo="Dónde se va el tiempo"
      sub={`${fmtMin(total)} por ejecución. Los ${top.length} pasos más lentos suman el ${pct(topSuma, total)} %.`}
      extra={<Segmented size="small" value={orden} onChange={setOrden} options={[{ label: 'Orden del proceso', value: 'proceso' }, { label: 'Más lentos primero', value: 'tiempo' }]} />}
    >
      <Barras items={ordenados} destacar={it => top.some(t => t.key === it.key)} />
      <Leyenda items={roles.map(r => ({ label: r, color: colores[r] }))} />
    </Panel>
  )
}

// ---------- Tiempo por rol ----------
export function TiempoPorRol({ pasos = [], colores = {} }) {
  if (!hayTiempos(pasos)) return null
  const total = sumaTiempos(pasos)
  const porRol = {}
  pasos.forEach(p => {
    const r = p.rol || 'Sin rol'
    porRol[r] = porRol[r] || { valor: 0, pasos: [] }
    porRol[r].valor += num(p.tiempo_min) || 0
    porRol[r].pasos.push(p.n)
  })
  const items = Object.entries(porRol)
    .map(([rol, d]) => ({
      key: rol,
      label: rol,
      valor: d.valor,
      color: colores[rol],
      sub: `${pct(d.valor, total)} %`,
      detalle: `${d.pasos.length} paso${d.pasos.length > 1 ? 's' : ''}: ${d.pasos.join(', ')}`
    }))
    .sort((a, b) => b.valor - a.valor)
  return (
    <Panel titulo="Carga por rol" sub="Minutos que dedica cada rol en una ejecución.">
      <Barras items={items} />
    </Panel>
  )
}

// ---------- Causas por capa ----------
const CAPAS = { proceso: 'Proceso', rol: 'Roles', decision: 'Decisiones', comunicacion: 'Comunicación', sistema: 'Sistemas', externa: 'Externa' }

export function CausasPorCapa({ causas = [] }) {
  if (!causas.length) return null
  const grupos = {}
  causas.forEach(c => { (grupos[c.capa] = grupos[c.capa] || []).push(c.causa) })
  const claves = Object.keys(CAPAS).filter(k => grupos[k])
  const items = claves.map((k) => ({
    key: k,
    label: CAPAS[k],
    valor: grupos[k].length,
    color: colorSerie(Object.keys(CAPAS).indexOf(k)),
    detalle: <ul className="viz-tip-lista">{grupos[k].map((c, j) => <li key={j}>{c}</li>)}</ul>
  })).sort((a, b) => b.valor - a.valor)
  return (
    <Panel titulo="Dónde están las causas" sub="Número de causas por capa." ayuda="Pasa el ratón por una barra para verlas.">
      <Barras items={items} formato={v => `${v} causa${v === 1 ? '' : 's'}`} />
    </Panel>
  )
}

// ---------- Matriz impacto × esfuerzo ----------
const NIVELES = ['alto', 'medio', 'bajo']
const ESFUERZOS = ['bajo', 'medio', 'alto']

function zona(impacto, esfuerzo) {
  if (impacto === 'alto' && esfuerzo !== 'alto') return { id: 'ya', label: 'Hacer ya' }
  if (impacto === 'alto') return { id: 'plan', label: 'Planificar' }
  if (esfuerzo !== 'alto') return { id: 'sobra', label: 'Si sobra tiempo' }
  return { id: 'descartar', label: 'Descartar por ahora' }
}

export function MatrizImpactoEsfuerzo({ acciones = [], titulo = 'Prioridades: impacto × esfuerzo' }) {
  const [filtro, setFiltro] = useState(null)
  const [hover, setHover] = useState(null)
  if (!acciones.length) return null
  const items = acciones.map((a, i) => ({ ...a, _k: `${a.prioridad ?? i + 1}`, _i: i }))
  const celda = (imp, esf) => items.filter(a => a.impacto === imp && a.esfuerzo === esf)
  const visibles = filtro ? items.filter(a => a.impacto === filtro.imp && a.esfuerzo === filtro.esf) : items
  return (
    <Panel titulo={titulo} ayuda="Haz clic en una casilla para filtrar las acciones.">
      <div className="viz-matriz">
        <div className="viz-matriz-eje-y">Impacto</div>
        <div className="viz-matriz-rejilla">
          {NIVELES.map(imp => ESFUERZOS.map(esf => {
            const z = zona(imp, esf)
            const lista = celda(imp, esf)
            const activa = filtro?.imp === imp && filtro?.esf === esf
            return (
              <button
                type="button"
                key={`${imp}-${esf}`}
                className={`viz-matriz-celda zona-${z.id} ${activa ? 'activa' : ''}`}
                onClick={() => setFiltro(activa ? null : { imp, esf })}
                aria-label={`Impacto ${imp}, esfuerzo ${esf}: ${lista.length} acciones`}
              >
                {esf === 'bajo' && <span className="viz-matriz-fila">{imp}</span>}
                {(imp === 'alto' && esf === 'bajo') || (imp === 'alto' && esf === 'alto') || (imp === 'bajo' && esf === 'bajo') || (imp === 'bajo' && esf === 'alto')
                  ? <span className="viz-matriz-zona">{z.label}</span> : null}
                <span className="viz-matriz-puntos">
                  {lista.map(a => (
                    <Tooltip key={a._i} title={<span><b>{a._k}.</b> {a.accion}{a.responsable_sugerido ? <><br />Responsable: {a.responsable_sugerido}</> : null}</span>}>
                      <span
                        className={`viz-punto ${hover === a._i ? 'hover' : ''}`}
                        onMouseEnter={() => setHover(a._i)}
                        onMouseLeave={() => setHover(null)}
                      >{a._k}</span>
                    </Tooltip>
                  ))}
                </span>
              </button>
            )
          }))}
          {ESFUERZOS.map(e => <div key={e} className="viz-matriz-col">{e}</div>)}
        </div>
        <div className="viz-matriz-eje-x">Esfuerzo</div>
      </div>
      <ol className="viz-matriz-lista">
        {visibles.map(a => (
          <li key={a._i} className={hover === a._i ? 'hover' : ''} onMouseEnter={() => setHover(a._i)} onMouseLeave={() => setHover(null)}>
            <span className="viz-punto">{a._k}</span>
            <span>{a.accion}</span>
            <span className="viz-matriz-zona-tag">{zona(a.impacto, a.esfuerzo).label}</span>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

// ---------- Antes / después ----------
export function AntesDespues({ c = {}, pasosActual = [], pasosFuturo = [], colores = {} }) {
  const filas = [
    { label: 'Tiempo por ejecución', a: num(c.tiempo_antes_min), d: num(c.tiempo_despues_min), f: fmtMin },
    { label: 'Pasos', a: num(c.pasos_antes), d: num(c.pasos_despues), f: v => (v === null ? '—' : String(v)) }
  ].filter(f => f.a !== null || f.d !== null)

  // Tiempo por rol antes y después, si las dos listas tienen tiempos
  const porRol = useMemo(() => {
    if (!hayTiempos(pasosActual) || !hayTiempos(pasosFuturo)) return []
    const acc = {}
    const sumar = (lista, campo) => lista.forEach(p => {
      const r = p.rol || 'Sin rol'
      acc[r] = acc[r] || { antes: 0, despues: 0 }
      acc[r][campo] += num(p.tiempo_min) || 0
    })
    sumar(pasosActual, 'antes')
    sumar(pasosFuturo, 'despues')
    return Object.entries(acc).map(([rol, v]) => ({ rol, ...v })).sort((x, y) => (y.antes - y.despues) - (x.antes - x.despues))
  }, [pasosActual, pasosFuturo])

  if (!filas.length) return null
  const maxRol = Math.max(1, ...porRol.flatMap(r => [r.antes, r.despues]))
  return (
    <Panel titulo="Antes y después" sub={c.estimado ? 'Cifras estimadas por la IA.' : undefined}>
      <div className="viz-ad">
        {filas.map(f => {
          const max = Math.max(1, f.a || 0, f.d || 0)
          const cambio = f.a ? Math.round(((f.d ?? f.a) - f.a) / f.a * 100) : null
          return (
            <div key={f.label} className="viz-ad-fila">
              <div className="viz-ad-cab">
                <span>{f.label}</span>
                {cambio !== null && cambio !== 0 && <span className={`viz-ad-delta ${cambio < 0 ? 'mejor' : 'peor'}`}>{cambio > 0 ? '+' : ''}{cambio} %</span>}
              </div>
              <div className="viz-ad-barra"><span className="viz-ad-tag">Antes</span><div className="viz-barra-pista"><div className="viz-barra antes" style={{ width: `${((f.a || 0) / max) * 100}%` }} /></div><b>{f.f(f.a)}</b></div>
              <div className="viz-ad-barra"><span className="viz-ad-tag">Después</span><div className="viz-barra-pista"><div className="viz-barra despues" style={{ width: `${((f.d || 0) / max) * 100}%` }} /></div><b>{f.f(f.d)}</b></div>
            </div>
          )
        })}
      </div>
      {porRol.length > 0 && (
        <div className="viz-ad-roles">
          <div className="viz-panel-sub">Tiempo por rol: antes y después</div>
          {porRol.map(r => (
            <Tooltip key={r.rol} title={`${r.rol}: ${fmtMin(r.antes)} → ${fmtMin(r.despues)}`}>
              <div className="viz-ad-rol">
                <span className="viz-barra-label"><i className="viz-dot" style={{ background: colores[r.rol] }} />{r.rol}</span>
                <div className="viz-ad-rol-barras">
                  <div className="viz-barra antes" style={{ width: `${(r.antes / maxRol) * 100}%` }} />
                  <div className="viz-barra despues" style={{ width: `${(r.despues / maxRol) * 100}%` }} />
                </div>
                <span className="viz-barra-valor">{fmtMin(r.antes)} → {fmtMin(r.despues)}</span>
              </div>
            </Tooltip>
          ))}
          <Leyenda items={[{ label: 'Antes', color: 'var(--viz-antes)' }, { label: 'Después', color: 'var(--viz-despues)' }]} />
        </div>
      )}
    </Panel>
  )
}

// ---------- Hoja de ruta ----------
const TIPOS_RUTA = {
  rapida: { label: 'Mejora rápida', color: 'var(--viz-2)' },
  fondo: { label: 'Mejora de fondo', color: 'var(--viz-1)' },
  ia: { label: 'Oportunidad de IA', color: 'var(--viz-ia)' }
}

export function HojaDeRuta({ plan = [], mejoras = [], oportunidades = [] }) {
  const [ocultos, setOcultos] = useState([])
  if (!plan.length) return null
  const porId = {}
  mejoras.forEach(m => { porId[m.id] = { tipo: m.tipo === 'rapida' ? 'rapida' : 'fondo', titulo: m.descripcion, detalle: m.beneficio, esfuerzo: m.esfuerzo, emea: m.requiere_emea, plazo: m.plazo } })
  oportunidades.forEach(o => { porId[o.id] = { tipo: 'ia', titulo: o.titulo, detalle: `${o.herramienta} · ${o.que_hace}`, esfuerzo: o.esfuerzo, aprobacion: o.disponibilidad === 'requiere_aprobacion' } })
  const tipos = Object.keys(TIPOS_RUTA).filter(t => Object.values(porId).some(x => x.tipo === t))
  const alternar = t => setOcultos(o => (o.includes(t) ? o.filter(x => x !== t) : [...o, t]))
  return (
    <Panel titulo="Hoja de ruta" sub="Fases del plan de implantación." ayuda="Pasa el ratón por cada acción para ver su detalle.">
      <div className="viz-ruta">
        {plan.map((f, i) => (
          <div key={i} className="viz-ruta-fase">
            <div className="viz-ruta-marca"><span>{i + 1}</span></div>
            <div className="viz-ruta-titulo">{f.fase}</div>
            <div className="viz-ruta-plazo">{f.plazo}</div>
            <div className="viz-ruta-acciones">
              {(f.acciones || []).map(id => {
                const a = porId[id]
                if (a && ocultos.includes(a.tipo)) return null
                const color = a ? TIPOS_RUTA[a.tipo].color : 'var(--viz-antes)'
                return (
                  <Tooltip key={id} title={a ? (
                    <span><b>{id} · {a.titulo}</b><br />{a.detalle}{a.esfuerzo ? <><br />Esfuerzo: {a.esfuerzo}</> : null}{a.emea ? <><br />{textoRequiereMatriz()}</> : null}{a.aprobacion ? <><br />Herramienta pendiente de aprobación</> : null}</span>
                  ) : id}>
                    <div className="viz-ruta-accion" style={{ '--accion-color': color }}>
                      <span className="viz-ruta-id">{a?.tipo === 'ia' ? <RobotOutlined /> : null} {id}</span>
                      <span className="viz-ruta-txt">{a?.titulo || ''}</span>
                      {(a?.emea || a?.aprobacion) && <span className="viz-ruta-flag" title={a.emea ? textoRequiereMatriz() : 'Requiere aprobación'}><GlobalOutlined /></span>}
                    </div>
                  </Tooltip>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <Leyenda items={tipos.map(t => ({ label: TIPOS_RUTA[t].label, color: TIPOS_RUTA[t].color, off: ocultos.includes(t), onClick: () => alternar(t) }))} />
    </Panel>
  )
}

// ---------- Ahorro con IA ----------
export function AhorroIA({ oportunidades = [] }) {
  if (!oportunidades.length) return null
  const conAhorro = oportunidades.filter(o => num(o.ahorro_min) !== null)
  const total = conAhorro.reduce((s, o) => s + o.ahorro_min, 0)
  const aprobadas = oportunidades.filter(o => o.disponibilidad === 'aprobada')
  const totalAprobadas = aprobadas.reduce((s, o) => s + (num(o.ahorro_min) || 0), 0)
  const items = [...oportunidades].sort((a, b) => (num(b.ahorro_min) || 0) - (num(a.ahorro_min) || 0)).map(o => ({
    key: o.id,
    label: `${o.id} · ${o.titulo}`,
    valor: num(o.ahorro_min) || 0,
    color: o.disponibilidad === 'aprobada' ? 'var(--viz-ia)' : 'var(--viz-antes)',
    sub: o.disponibilidad === 'aprobada' ? 'aprobada' : 'requiere aprobación',
    detalle: <span><b>{o.herramienta}</b> · {TIPO_IA[o.tipo] || o.tipo}<br />{o.que_hace}<br />Supervisión: {o.supervision}</span>
  }))
  return (
    <Panel
      titulo="Ahorro estimado con IA"
      sub={total ? `Hasta ${fmtMin(total)} por ejecución; ${fmtMin(totalAprobadas)} con herramientas ya aprobadas. Estimación de la IA.` : 'Sin estimación de ahorro.'}
    >
      <Barras items={items} />
      <Leyenda items={[{ label: 'Herramienta aprobada', color: 'var(--viz-ia)' }, { label: 'Requiere aprobación', color: 'var(--viz-antes)' }]} />
    </Panel>
  )
}

// ---------- Indicadores ----------
export function Kpis({ items }) {
  return (
    <div className="viz-kpis">
      {items.filter(Boolean).map(k => (
        <div key={k.label} className={`viz-kpi ${k.tono ? `tono-${k.tono}` : ''}`}>
          <div className="viz-kpi-label">{k.label}</div>
          <div className="viz-kpi-valor">{k.valor}</div>
          {k.sub && <div className="viz-kpi-sub">{k.sub}</div>}
        </div>
      ))}
    </div>
  )
}

export function TagDisponibilidad({ value }) {
  return value === 'aprobada'
    ? <Tag className="tag-ia">Herramienta aprobada</Tag>
    : <Tag color="orange">Requiere aprobación</Tag>
}
