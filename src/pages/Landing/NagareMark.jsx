// Símbolo de Nagare: tres corrientes (acero, salvia y tinta) y el recorrido que las une
// por tres puntos con halo. Trazos copiados de public/brand/nagare-simbolo-placa-claro.svg.
// Colores: variables de nagare-tokens.css.
//
//   variant   'light' | 'dark'
//   showPath  muestra el recorrido y los tres puntos
//   plate     dibuja la placa redondeada (sin placa: corrientes grandes de la portada)
//   weight    grosor de las ondas (más grueso en tamaños pequeños)
//   height    alto en px; el ancho sale de la proporción
//   title     si se da, el SVG es una imagen con nombre; si no, es decorativo

const ONDAS = [
  'M225 330 Q345 170 470 330 T720 330 T970 330',
  'M225 560 Q345 400 470 560 T720 560 T970 560',
  'M225 790 Q345 630 470 790 T720 790 T970 790'
]
const RECORRIDO = 'M345 250 C440 300 520 560 595 640 S780 700 845 710'
const NODOS = [[345, 250], [595, 640], [845, 710]]

const COLORES = {
  light: {
    placa: 'var(--ng-plate-light)',
    ondas: ['var(--ng-steel)', 'var(--ng-sage)', 'var(--ng-ink)'],
    linea: 'var(--ng-ink)',
    halo: 'var(--ng-white)'
  },
  dark: {
    placa: 'var(--ng-plate-dark)',
    ondas: ['var(--ng-steel-light)', 'var(--ng-sage-light)', 'var(--ng-snow)'],
    linea: 'var(--ng-snow)',
    halo: 'var(--ng-plate-dark)'
  }
}

// Placa: la caja del SVG original y el ajuste que centra las ondas dentro
const CON_PLACA = { viewBox: '300 74 650 876', transform: 'translate(175.9 103.4) scale(0.7517)' }
const SIN_PLACA = { viewBox: '200 150 830 760', transform: undefined }

export default function NagareMark({
  variant = 'light',
  showPath = true,
  plate = true,
  weight = 70,
  height = 40,
  halo,
  title,
  className = ''
}) {
  const c = COLORES[variant] || COLORES.light
  const caja = plate ? CON_PLACA : SIN_PLACA
  const [, , w, h] = caja.viewBox.split(' ').map(Number)
  const colorHalo = halo || (plate ? c.halo : 'var(--ng-night-2)')
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': 'true', focusable: 'false' }

  return (
    <svg
      viewBox={caja.viewBox}
      height={height}
      width={Math.round((height * w) / h)}
      className={`ng-mark ${className}`.trim()}
      {...a11y}
    >
      {plate && <rect x="300" y="74" width="650" height="876" rx="56" fill={c.placa} />}
      <g transform={caja.transform}>
        {ONDAS.map((d, i) => (
          <path key={d} d={d} pathLength="1" className="ng-mark-wave" fill="none" stroke={c.ondas[i]} strokeWidth={weight} />
        ))}
        {showPath && (
          <>
            <path d={RECORRIDO} pathLength="1" className="ng-mark-path" fill="none" stroke={c.linea} strokeWidth="7" strokeLinecap="round" />
            {NODOS.map(([cx, cy]) => (
              <g key={cx} className="ng-mark-node">
                <circle cx={cx} cy={cy} r="32" fill={colorHalo} />
                <circle cx={cx} cy={cy} r="22" fill={colorHalo} stroke={c.linea} strokeWidth="8" />
              </g>
            ))}
          </>
        )}
      </g>
    </svg>
  )
}
