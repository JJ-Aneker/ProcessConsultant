// Captura los gráficos del análisis como PNG para el documento Word.
// Se dibujan fuera de la vista con la paleta del tema ejecutivo (la que mejor se imprime).
import { createRoot } from 'react-dom/client'
import { toPng, getFontEmbedCSS } from 'html-to-image'
import FlujoProceso, { medidasFlujo } from '../../components/graficos/FlujoProceso'
import { TiempoPorPaso, CausasPorCapa, MatrizImpactoEsfuerzo, AntesDespues, AhorroIA, HojaDeRuta } from '../../components/graficos/Graficos'
import { mapaColoresRol } from '../../components/graficos/datos'

const ANCHO = 820

function Lienzo({ resultados }) {
  const cap = resultados.captura?.json || {}
  const diag = resultados.diagnostico?.json || {}
  const opt = resultados.optimizacion?.json || {}
  const actual = cap.pasos || []
  const futuro = opt.proceso_futuro || []
  const ia = opt.oportunidades_ia || []
  const colores = mapaColoresRol(actual, futuro)
  const bloque = (id, hijo, ancho = ANCHO) => <div key={id} data-captura={id} style={{ width: ancho }}>{hijo}</div>

  const piezas = []
  if (actual.length) {
    piezas.push(bloque('flujo_actual',
      <FlujoProceso estatico orientacion="vertical" actual={actual} vistaInicial="actual"
        mejoras={opt.mejoras || []} pasosEliminados={opt.pasos_eliminados || []} />,
      medidasFlujo(actual, true).ancho))
    piezas.push(bloque('tiempo_paso', <TiempoPorPaso pasos={actual} colores={colores} />))
  }
  if ((diag.causas || []).length) piezas.push(bloque('causas', <CausasPorCapa causas={diag.causas} />))
  if ((diag.acciones || []).length) piezas.push(bloque('matriz', <MatrizImpactoEsfuerzo acciones={diag.acciones} />))
  if (futuro.length) {
    piezas.push(bloque('flujo_futuro',
      <FlujoProceso estatico orientacion="vertical" futuro={futuro} vistaInicial="futuro" oportunidadesIA={ia} />,
      medidasFlujo(futuro, true).ancho))
    piezas.push(bloque('antes_despues', <AntesDespues c={opt.comparativa} pasosActual={actual} pasosFuturo={futuro} colores={colores} />))
  }
  if (ia.length) piezas.push(bloque('ahorro_ia', <AhorroIA oportunidades={ia} />))
  if ((opt.plan_implantacion || []).length) {
    piezas.push(bloque('hoja_ruta', <HojaDeRuta plan={opt.plan_implantacion} mejoras={opt.mejoras} oportunidades={ia} />))
  }
  return <>{piezas}</>
}

const esperar = (ms) => new Promise(r => setTimeout(r, ms))
const fotograma = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))

// Espera a que React Flow haya medido y mostrado todos los nodos
async function esperarFlujos(host) {
  const limite = Date.now() + 4000
  while (Date.now() < limite) {
    const nodos = [...host.querySelectorAll('.react-flow__node')]
    if (nodos.length && nodos.every(n => getComputedStyle(n).visibility !== 'hidden')) return
    if (!host.querySelector('.react-flow')) return
    await esperar(100)
  }
}

async function aBytes(dataUrl) {
  const res = await fetch(dataUrl)
  return new Uint8Array(await res.arrayBuffer())
}

export async function capturarGraficos(resultados, onProgreso) {
  const host = document.createElement('div')
  host.className = 'captura'
  host.setAttribute('data-theme', 'light')
  host.setAttribute('data-palette', 'executive')
  host.setAttribute('aria-hidden', 'true')
  document.body.appendChild(host)
  const root = createRoot(host)
  const imagenes = {}
  try {
    root.render(<Lienzo resultados={resultados || {}} />)
    await fotograma()
    await esperarFlujos(host)
    await esperar(150)

    const fondo = getComputedStyle(host).getPropertyValue('--bg-card').trim() || undefined
    let fontEmbedCSS
    try { fontEmbedCSS = await getFontEmbedCSS(host) } catch { fontEmbedCSS = undefined }

    const elementos = [...host.querySelectorAll('[data-captura]')]
    for (const [i, el] of elementos.entries()) {
      onProgreso?.(`Preparando gráficos (${i + 1} de ${elementos.length})…`)
      const opciones = { pixelRatio: 2, backgroundColor: fondo, cacheBust: false }
      let url
      try {
        url = await toPng(el, fontEmbedCSS ? { ...opciones, fontEmbedCSS } : opciones)
      } catch {
        url = await toPng(el, { ...opciones, skipFonts: true })
      }
      imagenes[el.dataset.captura] = { data: await aBytes(url), width: el.offsetWidth, height: el.offsetHeight }
    }
  } finally {
    root.unmount()
    host.remove()
  }
  return imagenes
}
