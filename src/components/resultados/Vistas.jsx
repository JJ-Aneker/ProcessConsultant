import { Table, Tag, Checkbox, Select, Switch, Collapse } from 'antd'
import { WarningOutlined, RobotOutlined } from '@ant-design/icons'
import { EText, EPara, ENum, EList, Seccion, TagNivel, setIn } from './comunes'
import VisionGeneral, { Flujo } from '../graficos/VisionGeneral'
import { TiempoPorPaso, TiempoPorRol, CausasPorCapa, MatrizImpactoEsfuerzo, AntesDespues, HojaDeRuta, AhorroIA, TagDisponibilidad } from '../graficos/Graficos'
import { TIPO_IA, mapaColoresRol } from '../graficos/datos'
import { capaExterna, etiquetaTipoRol, matrizCorta, empresaActiva } from '../../config/empresaActiva'
import '../../styles/graficos.css'

// Columna de tabla con celda editable
const col = (title, key, set, readOnly, arrKey, opts = {}) => ({
  title,
  dataIndex: key,
  key,
  width: opts.width,
  render: (v, _r, i) => {
    const ruta = [arrKey, i, key]
    if (opts.numero) return <ENum value={v} readOnly={readOnly} onChange={x => set(ruta, x)} />
    if (opts.select) {
      return readOnly
        ? (opts.tag ? opts.tag(v) : v)
        : <Select size="small" value={v} onChange={x => set(ruta, x)} options={opts.select.map(o => ({ value: o, label: opts.etiqueta ? opts.etiqueta(o) : o }))} style={{ minWidth: 100 }} variant="borderless" />
    }
    if (opts.bool) return <Switch size="small" checked={!!v} disabled={readOnly} onChange={x => set(ruta, x)} />
    return <EText value={v} readOnly={readOnly} onChange={x => set(ruta, x)} />
  }
})

const tabla = (data, columns) => (
  <Table
    className="res-tabla"
    size="small"
    pagination={false}
    rowKey="_i"
    dataSource={(data || []).map((r, i) => ({ ...r, _i: i }))}
    columns={columns}
    scroll={{ x: 'max-content' }}
  />
)

const CAMPO = ({ label, children }) => (
  <div className="res-campo">
    <div className="res-campo-label">{label}</div>
    <div>{children}</div>
  </div>
)

// ---------- 1 · Captura ----------
const TIPO_ALERTA = {
  dependencia_persona: 'Dependencia de una persona',
  decision_mal_ubicada: 'Decisión mal ubicada',
  paso_innecesario: 'Paso innecesario',
  sin_dueno: 'Paso sin dueño',
  otro: 'Otro'
}

export function CapturaView({ json, set, readOnly }) {
  const colores = mapaColoresRol(json.pasos || [])
  return (
    <>
      {(json.pasos || []).length > 0 && (
        <div className="viz-bloque">
          <Flujo actual={json.pasos} />
          <div className="viz-rejilla">
            <TiempoPorPaso pasos={json.pasos} colores={colores} />
            <TiempoPorRol pasos={json.pasos} colores={colores} />
          </div>
        </div>
      )}

      {(json.senales_alerta || []).length > 0 && (
        <Seccion titulo="Señales de alerta" tono="alerta">
          <ul className="res-alertas">
            {json.senales_alerta.map((s, i) => (
              <li key={i}>
                <WarningOutlined />
                <span className="res-alerta-tipo">{TIPO_ALERTA[s.tipo] || s.tipo}</span>
                <EText value={s.detalle} readOnly={readOnly} onChange={v => set(['senales_alerta', i, 'detalle'], v)} />
              </li>
            ))}
          </ul>
        </Seccion>
      )}

      <Seccion titulo="Resumen">
        <CAMPO label="Objetivo"><EPara value={json.objetivo} readOnly={readOnly} onChange={v => set(['objetivo'], v)} /></CAMPO>
        <div className="res-dos">
          <CAMPO label="Empieza cuando"><EText value={json.disparador} readOnly={readOnly} onChange={v => set(['disparador'], v)} /></CAMPO>
          <CAMPO label="Termina cuando"><EText value={json.fin} readOnly={readOnly} onChange={v => set(['fin'], v)} /></CAMPO>
        </div>
        <CAMPO label="Criterio de éxito"><EText value={json.criterio_exito} readOnly={readOnly} onChange={v => set(['criterio_exito'], v)} /></CAMPO>
      </Seccion>

      <Seccion titulo="Pasos del proceso actual">
        {tabla(json.pasos, [
          { title: '#', dataIndex: 'n', key: 'n', width: 40 },
          col('Acción', 'accion', set, readOnly, 'pasos'),
          col('Rol', 'rol', set, readOnly, 'pasos'),
          col('Sistema', 'sistema', set, readOnly, 'pasos'),
          col('Entrada', 'entrada', set, readOnly, 'pasos'),
          col('Salida', 'salida', set, readOnly, 'pasos'),
          col('Min', 'tiempo_min', set, readOnly, 'pasos', { numero: true, width: 70 }),
          col('Decisión', 'decision', set, readOnly, 'pasos', { bool: true, width: 80 })
        ])}
      </Seccion>

      <Seccion titulo="Roles">
        {tabla(json.roles, [
          col('Rol', 'rol', set, readOnly, 'roles'),
          col('Responsabilidad', 'responsabilidad', set, readOnly, 'roles'),
          col('Tipo', 'tipo', set, readOnly, 'roles', {
            // «emea» es la organización de la que depende la empresa; sin ella no se ofrece
            select: ['interno', ...(empresaActiva().matriz ? ['emea'] : []), 'partner', 'cliente', 'proveedor'],
            etiqueta: etiquetaTipoRol, tag: etiquetaTipoRol, width: 120
          })
        ])}
      </Seccion>

      <Seccion titulo="Puntos críticos">
        <EList items={json.puntos_criticos} readOnly={readOnly} onChange={v => set(['puntos_criticos'], v)} />
      </Seccion>
    </>
  )
}

// ---------- 2 · Diagnóstico ----------
const CAPAS = { proceso: 'Proceso', rol: 'Roles', decision: 'Decisiones', comunicacion: 'Comunicación', sistema: 'Sistemas', get externa() { return capaExterna() } }
const NIVELES = ['alto', 'medio', 'bajo']

export function DiagnosticoView({ json, set, readOnly }) {
  const causas = (json.causas || []).map((c, i) => ({ ...c, _i: i }))
  const capas = [...new Set(causas.map(c => c.capa))]
  return (
    <>
      <Seccion titulo="Qué está pasando">
        <EPara value={json.resumen} readOnly={readOnly} onChange={v => set(['resumen'], v)} />
      </Seccion>

      <div className="viz-bloque">
        <div className="viz-rejilla">
          <CausasPorCapa causas={json.causas} />
          <MatrizImpactoEsfuerzo acciones={json.acciones} />
        </div>
      </div>

      <Seccion titulo="Causas, por capa">
        {capas.map(capa => (
          <div key={capa} className="res-capa">
            <div className="res-capa-titulo">{CAPAS[capa] || capa}</div>
            {causas.filter(c => c.capa === capa).map(c => (
              <div key={c._i} className="res-causa">
                <EText strong value={c.causa} readOnly={readOnly} onChange={v => set(['causas', c._i, 'causa'], v)} />
                <div className="res-causa-det"><span>Evidencia:</span> <EText value={c.evidencia} readOnly={readOnly} onChange={v => set(['causas', c._i, 'evidencia'], v)} /></div>
                <div className="res-causa-det"><span>Cómo genera el problema:</span> <EText value={c.como_genera_problema} readOnly={readOnly} onChange={v => set(['causas', c._i, 'como_genera_problema'], v)} /></div>
              </div>
            ))}
          </div>
        ))}
        <CAMPO label="Origen"><EPara value={json.origen} readOnly={readOnly} onChange={v => set(['origen'], v)} /></CAMPO>
      </Seccion>

      <Seccion titulo="Acciones, por prioridad">
        {tabla(json.acciones, [
          { title: '#', dataIndex: 'prioridad', key: 'prioridad', width: 40 },
          col('Acción', 'accion', set, readOnly, 'acciones'),
          col('Causa que resuelve', 'causa_que_resuelve', set, readOnly, 'acciones'),
          col('Impacto', 'impacto', set, readOnly, 'acciones', { select: NIVELES, tag: v => <TagNivel value={v} />, width: 100 }),
          col('Esfuerzo', 'esfuerzo', set, readOnly, 'acciones', { select: NIVELES, tag: v => <TagNivel value={v} />, width: 100 }),
          col('Responsable', 'responsable_sugerido', set, readOnly, 'acciones')
        ])}
      </Seccion>

      <Seccion titulo="Si no se corrige en 90 días" tono="alerta">
        <EPara value={json.riesgo_90_dias} readOnly={readOnly} onChange={v => set(['riesgo_90_dias'], v)} />
      </Seccion>

      <Seccion titulo="Alertas">
        <EList items={json.alertas} readOnly={readOnly} onChange={v => set(['alertas'], v)} />
      </Seccion>
    </>
  )
}

// ---------- 3 · Optimización ----------
const COLOR_CAMBIO = { nuevo: 'blue', modificado: 'gold', igual: 'default' }

function Comparativa({ c = {}, set, readOnly }) {
  const fila = (label, a, d, ka, kd, suf) => (
    <div className="res-comp">
      <div className="res-comp-label">{label}</div>
      <div className="res-comp-vals">
        <span><ENum value={a} readOnly={readOnly} onChange={v => set(['comparativa', ka], v)} />{suf}</span>
        <span className="res-comp-flecha">→</span>
        <span className="res-comp-despues"><ENum value={d} readOnly={readOnly} onChange={v => set(['comparativa', kd], v)} />{suf}</span>
      </div>
    </div>
  )
  return (
    <div className="res-comparativa">
      {fila('Pasos', c.pasos_antes, c.pasos_despues, 'pasos_antes', 'pasos_despues', '')}
      {fila('Tiempo por ejecución', c.tiempo_antes_min, c.tiempo_despues_min, 'tiempo_antes_min', 'tiempo_despues_min', ' min')}
      {c.estimado && <div className="res-comp-nota">Cifras estimadas por la IA</div>}
    </div>
  )
}

function OportunidadesIA({ items = [], set, readOnly }) {
  if (!items.length) return <p className="res-empty">La IA no ha propuesto oportunidades para este proceso.</p>
  return (
    <div className="ia-tarjetas">
      {items.map((o, i) => (
        <div key={o.id || i} className={`ia-tarjeta ${o.disponibilidad === 'aprobada' ? '' : 'pendiente'}`}>
          <div className="ia-tarjeta-cab">
            <span className="ia-tarjeta-id"><RobotOutlined /> {o.id}</span>
            <span className="ia-tarjeta-titulo"><EText strong value={o.titulo} readOnly={readOnly} onChange={v => set(['oportunidades_ia', i, 'titulo'], v)} /></span>
          </div>
          <div className="ia-tarjeta-herr"><EText value={o.herramienta} readOnly={readOnly} onChange={v => set(['oportunidades_ia', i, 'herramienta'], v)} /> · {TIPO_IA[o.tipo] || o.tipo}</div>
          <div><EText value={o.que_hace} readOnly={readOnly} onChange={v => set(['oportunidades_ia', i, 'que_hace'], v)} /></div>
          <div className="ia-tarjeta-campo"><span>Beneficio: </span><EText value={o.beneficio} readOnly={readOnly} onChange={v => set(['oportunidades_ia', i, 'beneficio'], v)} /></div>
          <div className="ia-tarjeta-campo"><span>Supervisión humana: </span><EText value={o.supervision} readOnly={readOnly} onChange={v => set(['oportunidades_ia', i, 'supervision'], v)} /></div>
          <div className="ia-tarjeta-campo"><span>Ahorro estimado: </span><ENum value={o.ahorro_min} readOnly={readOnly} onChange={v => set(['oportunidades_ia', i, 'ahorro_min'], v)} /> min por ejecución</div>
          <div className="ia-tarjeta-pie">
            <TagDisponibilidad value={o.disponibilidad} />
            <span className="res-campo-label">Esfuerzo</span> <TagNivel value={o.esfuerzo} />
            {(o.pasos || []).length > 0 && <Tag>Pasos {o.pasos.join(', ')}</Tag>}
          </div>
        </div>
      ))}
    </div>
  )
}

export function OptimizacionView({ json, set, readOnly, resultados }) {
  const actual = resultados?.captura?.json?.pasos || []
  const futuro = json.proceso_futuro || []
  const colores = mapaColoresRol(actual, futuro)
  const mejoras = (json.mejoras || []).map((m, i) => ({ ...m, _i: i }))
  const tablaMejoras = (tipo) => {
    const filas = mejoras.filter(m => m.tipo === tipo)
    if (!filas.length) return <p className="res-empty">Ninguna.</p>
    return (
      <Table className="res-tabla" size="small" pagination={false} rowKey="_i" dataSource={filas} scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Id', dataIndex: 'id', key: 'id', width: 50 },
          { title: 'Mejora', key: 'd', render: r => <EText value={r.descripcion} readOnly={readOnly} onChange={v => set(['mejoras', r._i, 'descripcion'], v)} /> },
          { title: 'Pasos', key: 'p', width: 70, render: r => (r.pasos_afectados || []).join(', ') },
          { title: 'Beneficio', key: 'b', render: r => <EText value={r.beneficio} readOnly={readOnly} onChange={v => set(['mejoras', r._i, 'beneficio'], v)} /> },
          { title: 'Esfuerzo', key: 'e', width: 90, render: r => <TagNivel value={r.esfuerzo} /> },
          { title: 'Plazo', key: 'pl', render: r => <EText value={r.plazo} readOnly={readOnly} onChange={v => set(['mejoras', r._i, 'plazo'], v)} /> },
          { title: matrizCorta(), key: 'em', width: 70, render: r => (r.requiere_emea ? <Tag color="purple">Sí</Tag> : 'No') }
        ]} />
    )
  }

  return (
    <>
      <Seccion titulo="Resumen">
        <EPara value={json.resumen} readOnly={readOnly} onChange={v => set(['resumen'], v)} />
        <Comparativa c={json.comparativa} set={set} readOnly={readOnly} />
      </Seccion>

      {futuro.length > 0 && (
        <div className="viz-bloque">
          <Flujo actual={actual} futuro={futuro} mejoras={json.mejoras || []} oportunidadesIA={json.oportunidades_ia || []} pasosEliminados={json.pasos_eliminados || []} vistaInicial="futuro" />
          <div className="viz-rejilla">
            <AntesDespues c={json.comparativa} pasosActual={actual} pasosFuturo={futuro} colores={colores} />
            <AhorroIA oportunidades={json.oportunidades_ia} />
          </div>
        </div>
      )}

      <Seccion titulo="Proceso futuro">
        {tabla(json.proceso_futuro, [
          { title: '#', dataIndex: 'n', key: 'n', width: 40 },
          col('Acción', 'accion', set, readOnly, 'proceso_futuro'),
          col('Rol', 'rol', set, readOnly, 'proceso_futuro'),
          col('Sistema', 'sistema', set, readOnly, 'proceso_futuro'),
          col('Min', 'tiempo_min', set, readOnly, 'proceso_futuro', { numero: true, width: 70 }),
          col('Automatizable', 'automatizable', set, readOnly, 'proceso_futuro', { bool: true, width: 100 }),
          col('Herramienta', 'herramienta', set, readOnly, 'proceso_futuro'),
          col('Cambio', 'cambio', set, readOnly, 'proceso_futuro', { select: ['nuevo', 'modificado', 'igual'], tag: v => <Tag color={COLOR_CAMBIO[v]}>{v}</Tag>, width: 120 })
        ])}
        {(json.pasos_eliminados || []).length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div className="res-campo-label">Pasos eliminados del proceso actual</div>
            <ul className="res-list">
              {json.pasos_eliminados.map((p, i) => (
                <li key={i}>Paso {p.paso_actual}: <EText value={p.motivo} readOnly={readOnly} onChange={v => set(['pasos_eliminados', i, 'motivo'], v)} /></li>
              ))}
            </ul>
          </div>
        )}
      </Seccion>

      <Seccion titulo="Mejoras rápidas">{tablaMejoras('rapida')}</Seccion>
      <Seccion titulo="Mejoras de fondo">{tablaMejoras('fondo')}</Seccion>

      {json.oportunidades_ia !== undefined && (
        <Seccion titulo={<span><RobotOutlined /> Oportunidades de IA</span>} tono="ia">
          <OportunidadesIA items={json.oportunidades_ia} set={set} readOnly={readOnly} />
        </Seccion>
      )}

      <Seccion titulo="Plan de implantación">
        <HojaDeRuta plan={json.plan_implantacion} mejoras={json.mejoras} oportunidades={json.oportunidades_ia} />
        {!readOnly && (json.plan_implantacion || []).length > 0 && (
          <Collapse
            ghost
            size="small"
            style={{ marginTop: 8 }}
            items={[{
              key: 'editar',
              label: 'Editar nombres y plazos de las fases',
              children: (
                <ol className="res-fases">
                  {json.plan_implantacion.map((f, i) => (
                    <li key={i}>
                      <div><EText strong value={f.fase} readOnly={readOnly} onChange={v => set(['plan_implantacion', i, 'fase'], v)} /> · <EText value={f.plazo} readOnly={readOnly} onChange={v => set(['plan_implantacion', i, 'plazo'], v)} /></div>
                      <div className="res-fase-acc">{(f.acciones || []).map(a => <Tag key={a}>{a}</Tag>)}</div>
                    </li>
                  ))}
                </ol>
              )
            }]}
          />
        )}
      </Seccion>

      <Seccion titulo="Riesgos del cambio">
        <EList items={json.riesgos_cambio} readOnly={readOnly} onChange={v => set(['riesgos_cambio'], v)} />
      </Seccion>
    </>
  )
}

// ---------- 4 · Control ----------
export function ControlView({ json, set, readOnly, marcas = {}, onMarcas }) {
  return (
    <>
      <Seccion titulo="Checklist de control" extra={<span className="res-campo-label">Marca lo que se cumple</span>}>
        <ul className="res-checklist">
          {(json.checklist || []).map((c, i) => (
            <li key={c.id || i} className={c.critico ? 'critico' : ''}>
              <Checkbox checked={!!marcas[c.id]} onChange={e => onMarcas?.({ ...marcas, [c.id]: e.target.checked })} />
              <span className="res-check-id">{c.id}</span>
              <span className="res-check-txt"><EText value={c.criterio} readOnly={readOnly} onChange={v => set(['checklist', i, 'criterio'], v)} /></span>
              {c.paso ? <Tag>Paso {c.paso}</Tag> : null}
              {c.critico && <Tag color="red">Crítico</Tag>}
            </li>
          ))}
        </ul>
      </Seccion>
      <div className="res-dos">
        <Seccion titulo="Señales de mala ejecución">
          <EList items={json.senales_mala_ejecucion} readOnly={readOnly} onChange={v => set(['senales_mala_ejecucion'], v)} />
        </Seccion>
        <Seccion titulo="Consecuencias si no se cumple">
          <EList items={json.consecuencias_incumplimiento} readOnly={readOnly} onChange={v => set(['consecuencias_incumplimiento'], v)} />
        </Seccion>
      </div>
    </>
  )
}

// ---------- 5a · SOP ----------
export function SopView({ json, set, readOnly }) {
  const info = json.info || {}
  return (
    <>
      <Seccion titulo={<EText value={json.nombre} readOnly={readOnly} onChange={v => set(['nombre'], v)} />}>
        <div className="res-info-grid">
          <CAMPO label="Rol responsable"><EText value={info.rol_responsable} readOnly={readOnly} onChange={v => set(['info', 'rol_responsable'], v)} /></CAMPO>
          <CAMPO label="Frecuencia"><EText value={info.frecuencia} readOnly={readOnly} onChange={v => set(['info', 'frecuencia'], v)} /></CAMPO>
          <CAMPO label="Tiempo estimado"><EText value={info.tiempo_estimado} readOnly={readOnly} onChange={v => set(['info', 'tiempo_estimado'], v)} /></CAMPO>
          <CAMPO label="Herramientas">{(info.herramientas || []).map(h => <Tag key={h}>{h}</Tag>)}</CAMPO>
        </div>
        <CAMPO label="Objetivo"><EPara value={json.objetivo} readOnly={readOnly} onChange={v => set(['objetivo'], v)} /></CAMPO>
        <CAMPO label="Cuándo se usa"><EPara value={json.cuando_se_usa} readOnly={readOnly} onChange={v => set(['cuando_se_usa'], v)} /></CAMPO>
      </Seccion>
      <Seccion titulo="Paso a paso">
        {tabla(json.pasos, [
          { title: '#', dataIndex: 'n', key: 'n', width: 40 },
          col('Qué se hace', 'que', set, readOnly, 'pasos'),
          col('Cómo', 'como', set, readOnly, 'pasos'),
          col('Criterio de éxito', 'criterio_exito', set, readOnly, 'pasos')
        ])}
      </Seccion>
      <div className="res-dos">
        <Seccion titulo="Checklist final"><EList items={json.checklist_final} readOnly={readOnly} onChange={v => set(['checklist_final'], v)} /></Seccion>
        <Seccion titulo="Excepciones"><EList items={json.excepciones} readOnly={readOnly} onChange={v => set(['excepciones'], v)} /></Seccion>
      </div>
      <Seccion titulo="Errores comunes">
        {tabla(json.errores_comunes, [
          col('Error', 'error', set, readOnly, 'errores_comunes'),
          col('Qué hacer', 'que_hacer', set, readOnly, 'errores_comunes')
        ])}
      </Seccion>
      <Seccion titulo="Decisiones que NO toma este rol" tono="alerta">
        <EList items={json.decisiones_fuera_del_rol} readOnly={readOnly} onChange={v => set(['decisiones_fuera_del_rol'], v)} />
      </Seccion>
    </>
  )
}

// ---------- 5b · Informe ejecutivo ----------
export function InformeView({ json, set, readOnly, resultados }) {
  return (
    <>
      <Seccion titulo={<EText value={json.titulo} readOnly={readOnly} onChange={v => set(['titulo'], v)} />}>
        <EPara value={json.resumen_ejecutivo} readOnly={readOnly} onChange={v => set(['resumen_ejecutivo'], v)} />
      </Seccion>

      {resultados && (
        <Seccion titulo="Visión general">
          <VisionGeneral resultados={resultados} />
        </Seccion>
      )}

      {json.apuesta_ia !== undefined && (
        <Seccion titulo={<span><RobotOutlined /> Inteligencia artificial: por dónde empezar</span>} tono="ia">
          <EPara value={json.apuesta_ia} readOnly={readOnly} onChange={v => set(['apuesta_ia'], v)} />
        </Seccion>
      )}
      <div className="res-dos">
        <Seccion titulo="Qué funciona"><EList items={json.que_funciona} readOnly={readOnly} onChange={v => set(['que_funciona'], v)} /></Seccion>
        <Seccion titulo="Qué no funciona"><EList items={json.que_no_funciona} readOnly={readOnly} onChange={v => set(['que_no_funciona'], v)} /></Seccion>
      </div>
      <Seccion titulo="Decisiones a tomar ahora">
        {tabla(json.decisiones_ahora, [
          col('Decisión', 'decision', set, readOnly, 'decisiones_ahora'),
          col('Por qué', 'por_que', set, readOnly, 'decisiones_ahora')
        ])}
      </Seccion>
      <div className="res-dos">
        <Seccion titulo="Pueden esperar"><EList items={json.decisiones_pueden_esperar} readOnly={readOnly} onChange={v => set(['decisiones_pueden_esperar'], v)} /></Seccion>
        <Seccion titulo="Riesgos a 30-90 días" tono="alerta"><EList items={json.riesgos_30_90_dias} readOnly={readOnly} onChange={v => set(['riesgos_30_90_dias'], v)} /></Seccion>
      </div>
    </>
  )
}

export const VISTAS = {
  captura: CapturaView,
  diagnostico: DiagnosticoView,
  optimizacion: OptimizacionView,
  control: ControlView,
  sop: SopView,
  informe: InformeView
}

export { setIn }
