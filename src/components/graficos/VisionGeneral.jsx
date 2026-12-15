// Visión general para el informe ejecutivo: cuadro de mando con los resultados de todos los pasos.
import { lazy, Suspense } from 'react'
import { Spin } from 'antd'
import { Kpis, AntesDespues, CausasPorCapa, MatrizImpactoEsfuerzo, HojaDeRuta, AhorroIA, Panel } from './Graficos'
import { fmtMin, mapaColoresRol, num, sumaTiempos } from './datos'

const FlujoProceso = lazy(() => import('./FlujoProceso'))

export function CargandoGrafico() {
  return <div className="viz-cargando"><Spin size="small" /> Cargando gráfico…</div>
}

export function Flujo(props) {
  return (
    <Suspense fallback={<CargandoGrafico />}>
      <FlujoProceso {...props} />
    </Suspense>
  )
}

export default function VisionGeneral({ resultados = {} }) {
  const cap = resultados.captura?.json || {}
  const diag = resultados.diagnostico?.json || {}
  const opt = resultados.optimizacion?.json || {}
  const actual = cap.pasos || []
  const futuro = opt.proceso_futuro || []
  const c = opt.comparativa || {}
  const ia = opt.oportunidades_ia || []
  const mejoras = opt.mejoras || []
  const colores = mapaColoresRol(actual, futuro)

  if (!actual.length && !futuro.length) return null

  const tAntes = num(c.tiempo_antes_min) ?? (sumaTiempos(actual) || null)
  const tDespues = num(c.tiempo_despues_min) ?? (sumaTiempos(futuro) || null)
  const reduccion = tAntes && tDespues !== null ? Math.round((1 - tDespues / tAntes) * 100) : null
  const ahorroIA = ia.reduce((s, o) => s + (num(o.ahorro_min) || 0), 0)
  const iaAprobadas = ia.filter(o => o.disponibilidad === 'aprobada').length

  return (
    <div className="vision">
      <Kpis items={[
        tAntes !== null && { label: 'Tiempo por ejecución', valor: tDespues !== null ? `${fmtMin(tAntes)} → ${fmtMin(tDespues)}` : fmtMin(tAntes), sub: c.estimado ? 'Estimado' : undefined },
        reduccion !== null && { label: 'Reducción de tiempo', valor: `${reduccion} %`, tono: reduccion > 0 ? 'bien' : undefined },
        (c.pasos_antes ?? actual.length) ? { label: 'Pasos', valor: `${c.pasos_antes ?? actual.length} → ${c.pasos_despues ?? futuro.length}` } : null,
        (diag.causas || []).length ? { label: 'Causas detectadas', valor: diag.causas.length, sub: `${(diag.acciones || []).length} acciones propuestas` } : null,
        mejoras.length ? { label: 'Mejoras', valor: mejoras.length, sub: `${mejoras.filter(m => m.tipo === 'rapida').length} rápidas · ${mejoras.filter(m => m.tipo !== 'rapida').length} de fondo` } : null,
        ia.length ? { label: 'Oportunidades de IA', valor: ia.length, sub: `${iaAprobadas} con herramienta aprobada${ahorroIA ? ` · hasta ${fmtMin(ahorroIA)}` : ''}`, tono: 'ia' } : null
      ]} />

      <Panel titulo="Flujo de trabajo" sub="Compara el proceso actual con el optimizado.">
        <Flujo actual={actual} futuro={futuro} mejoras={mejoras} oportunidadesIA={ia} pasosEliminados={opt.pasos_eliminados || []} vistaInicial="futuro" />
      </Panel>

      <div className="viz-rejilla">
        <AntesDespues c={c} pasosActual={actual} pasosFuturo={futuro} colores={colores} />
        <CausasPorCapa causas={diag.causas} />
      </div>

      <div className="viz-rejilla">
        <MatrizImpactoEsfuerzo acciones={diag.acciones} />
        <AhorroIA oportunidades={ia} />
      </div>

      <HojaDeRuta plan={opt.plan_implantacion} mejoras={mejoras} oportunidades={ia} />
    </div>
  )
}
