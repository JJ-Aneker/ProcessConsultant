import { Typography, Tag, Button, Alert } from 'antd'
import { PlusOutlined, CloseOutlined, EditOutlined } from '@ant-design/icons'

const { Text, Paragraph } = Typography

// Copia inmutable con un valor cambiado en la ruta indicada
export function setIn(obj, path, value) {
  if (!path.length) return value
  const [k, ...rest] = path
  const base = Array.isArray(obj) ? [...obj] : { ...(obj || {}) }
  base[k] = setIn(base[k], rest, value)
  return base
}

const editCfg = (onChange, readOnly) => (readOnly ? false : { onChange, icon: <EditOutlined />, tooltip: 'Editar' })

// Texto editable en línea (corto)
export function EText({ value, onChange, readOnly, strong }) {
  const v = value === null || value === undefined ? '' : String(value)
  return <Text strong={strong} editable={editCfg(onChange, readOnly)}>{v}</Text>
}

// Párrafo editable en línea (largo)
export function EPara({ value, onChange, readOnly }) {
  return <Paragraph className="res-para" editable={editCfg(onChange, readOnly)}>{value || ''}</Paragraph>
}

// Número editable (se guarda como número si se puede)
export function ENum({ value, onChange, readOnly, suffix }) {
  const v = value === null || value === undefined ? '—' : String(value)
  return (
    <Text editable={editCfg(t => {
      const n = Number(String(t).replace(',', '.'))
      onChange(t.trim() === '' || t.trim() === '—' ? null : (Number.isFinite(n) ? n : t))
    }, readOnly)}>{v}</Text>
  )
}

// Lista de textos editable: añadir, editar y quitar
export function EList({ items = [], onChange, readOnly, empty = 'Nada que señalar.' }) {
  if (!items.length && readOnly) return <p className="res-empty">{empty}</p>
  return (
    <div>
      <ul className="res-list">
        {items.map((it, i) => (
          <li key={i}>
            <EText value={it} readOnly={readOnly} onChange={v => onChange(items.map((x, j) => (j === i ? v : x)))} />
            {!readOnly && (
              <Button size="small" type="text" icon={<CloseOutlined />} aria-label="Quitar"
                onClick={() => onChange(items.filter((_, j) => j !== i))} className="res-list-del" />
            )}
          </li>
        ))}
      </ul>
      {!items.length && <p className="res-empty">{empty}</p>}
      {!readOnly && (
        <Button size="small" type="link" icon={<PlusOutlined />} onClick={() => onChange([...items, 'Nuevo punto'])} style={{ paddingLeft: 0 }}>
          Añadir
        </Button>
      )}
    </div>
  )
}

export function Seccion({ titulo, children, extra, tono }) {
  return (
    <section className={`res-seccion ${tono ? `res-${tono}` : ''}`}>
      <div className="res-seccion-head">
        <h3 className="res-seccion-titulo">{titulo}</h3>
        {extra}
      </div>
      {children}
    </section>
  )
}

const COLOR_NIVEL = { alto: 'red', medio: 'gold', bajo: 'green' }
export function TagNivel({ value }) {
  return <Tag color={COLOR_NIVEL[value] || 'default'}>{value || '—'}</Tag>
}

const COLOR_CONFIANZA = { alta: 'green', media: 'gold', baja: 'red' }

// Supuestos, datos que faltan y confianza: siempre visibles si tienen contenido
export function Comunes({ json, set, readOnly, onCompletar }) {
  const supuestos = json.supuestos || []
  const faltan = json.datos_faltantes || []
  return (
    <div className="res-comunes">
      {json.confianza && (
        <div className="res-confianza">
          Confianza del análisis: <Tag color={COLOR_CONFIANZA[json.confianza]}>{json.confianza}</Tag>
        </div>
      )}
      {faltan.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message="Datos que faltan"
          description={<EList items={faltan} readOnly={readOnly} onChange={v => set(['datos_faltantes'], v)} />}
          action={onCompletar && <Button size="small" onClick={onCompletar}>Completar en el formulario</Button>}
        />
      )}
      {supuestos.length > 0 && (
        <Alert
          type="info"
          showIcon
          message="Supuestos con los que ha trabajado la IA"
          description={<EList items={supuestos} readOnly={readOnly} onChange={v => set(['supuestos'], v)} />}
        />
      )}
    </div>
  )
}
