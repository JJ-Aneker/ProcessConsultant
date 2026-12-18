// Símbolo de Nagare (logotipo definitivo, public/brand/nagare-simbolo.svg): tres corrientes
// (azul, verde y blanco) y el recorrido que las une por tres puntos con halo.
// Las ondas son una senoide muestreada igual que en el SVG original (97 puntos, amplitud 58,
// periodo de 64 puntos): coincide con el archivo salvo dos puntos por onda que difieren
// 0,1 unidades por el redondeo. Colores en nagare-tokens.css.
//
//   plate     dibuja la placa redondeada azul (icono de app); sin placa, solo el símbolo
//   showPath  muestra el recorrido y los tres puntos
//   halo      color del halo de los puntos: el del fondo sobre el que va el símbolo
//   height    alto en px; el ancho sale de la proporción
//   title     si se da, el SVG es una imagen con nombre; si no, es decorativo

const onda = (base) => {
  const puntos = []
  for (let i = 0; i <= 96; i++) {
    const x = 205 + (i * 614) / 96
    const y = base - 58 * Math.sin((2 * Math.PI * i) / 64)
    puntos.push(`${x.toFixed(1)},${y.toFixed(1)}`)
  }
  return `M${puntos.join(' L')}`
}

const ONDAS = [onda(331), onda(519), onda(707)]
const COLORES_ONDAS = ['var(--ng-brand-blue)', 'var(--ng-brand-green)', 'var(--ng-brand-white)']
const RECORRIDO = 'M307,273 C380,320 440,530 512,577 C570,616 640,632 690,630'
const NODOS = [[307, 273], [512, 577], [716, 649]]

export default function NagareMark({
  plate = false,
  showPath = true,
  height = 40,
  halo,
  title,
  className = ''
}) {
  const viewBox = plate ? '0 0 1024 1024' : '168 222 688 596'
  const [, , w, h] = viewBox.split(' ').map(Number)
  const colorHalo = halo || 'var(--ng-brand-bg)'
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': 'true', focusable: 'false' }

  return (
    <svg
      viewBox={viewBox}
      height={height}
      width={Math.round((height * w) / h)}
      className={`ng-mark ${className}`.trim()}
      {...a11y}
    >
      {plate && <rect width="1024" height="1024" rx="222" fill="var(--ng-brand-bg)" />}
      {ONDAS.map((d, i) => (
        <path key={i} d={d} pathLength="1" className="ng-mark-wave" fill="none"
          stroke={COLORES_ONDAS[i]} strokeWidth="58" strokeLinejoin="round" />
      ))}
      {showPath && (
        <>
          <path d={RECORRIDO} pathLength="1" className="ng-mark-path" fill="none"
            stroke="var(--ng-brand-white)" strokeWidth="3.6" strokeLinecap="round" />
          {NODOS.map(([cx, cy]) => (
            <g key={cx} className="ng-mark-node">
              <circle cx={cx} cy={cy} r="26" fill={colorHalo} />
              <circle cx={cx} cy={cy} r="17.5" fill="none" stroke="var(--ng-brand-white)" strokeWidth="6" />
            </g>
          ))}
        </>
      )}
    </svg>
  )
}
