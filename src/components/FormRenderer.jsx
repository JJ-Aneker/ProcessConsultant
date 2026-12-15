import { Form, Input, Select, Checkbox, InputNumber, Radio, Button } from 'antd'
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons'
import { camposVisibles } from '../config/formularios'

const { TextArea } = Input

function Lista({ field, value, onChange }) {
  const filas = Array.isArray(value) && value.length ? value : Array.from({ length: field.minRows || 1 }, () => ({}))

  const setCelda = (i, col, v) => {
    const next = filas.map((r, idx) => (idx === i ? { ...r, [col]: v } : r))
    onChange(next)
  }
  const add = () => onChange([...filas, {}])
  const remove = (i) => onChange(filas.filter((_, idx) => idx !== i))

  const template = field.columns.map(c => (c.width ? `${c.width}px` : 'minmax(0, 1fr)')).join(' ') + ' 32px'

  return (
    <div className="lista-campo">
      <div className="lista-fila lista-cabecera" style={{ gridTemplateColumns: `28px ${template}` }}>
        <span>#</span>
        {field.columns.map(c => <span key={c.id}>{c.label}{c.required ? ' *' : ''}</span>)}
        <span />
      </div>
      {filas.map((fila, i) => (
        <div key={i} className="lista-fila" style={{ gridTemplateColumns: `28px ${template}` }}>
          <span className="lista-n">{i + 1}</span>
          {field.columns.map(c => {
            const v = fila?.[c.id]
            if (c.type === 'numero') {
              return <InputNumber key={c.id} min={0} value={v ?? null} onChange={x => setCelda(i, c.id, x)} style={{ width: '100%' }} aria-label={c.label} />
            }
            if (c.type === 'select') {
              return <Select key={c.id} value={v || undefined} onChange={x => setCelda(i, c.id, x)} options={c.options.map(o => ({ value: o, label: o }))} placeholder="Elegir" aria-label={c.label} />
            }
            return <Input key={c.id} value={v || ''} placeholder={c.placeholder} onChange={e => setCelda(i, c.id, e.target.value)} aria-label={c.label} />
          })}
          <Button type="text" icon={<DeleteOutlined />} onClick={() => remove(i)} disabled={filas.length <= 1} aria-label="Quitar fila" />
        </div>
      ))}
      <Button type="dashed" icon={<PlusOutlined />} onClick={add} style={{ marginTop: 8 }}>Añadir fila</Button>
    </div>
  )
}

function MultiTexto({ field, value, onChange }) {
  const v = value || { seleccion: [], otra: '' }
  return (
    <div>
      <Checkbox.Group
        className="chips-group"
        options={field.options}
        value={v.seleccion}
        onChange={sel => onChange({ ...v, seleccion: sel })}
      />
      {v.seleccion?.includes('Otra') && (
        <Input
          style={{ marginTop: 8, maxWidth: 420 }}
          placeholder="Indica cuál"
          value={v.otra || ''}
          onChange={e => onChange({ ...v, otra: e.target.value })}
        />
      )}
    </div>
  )
}

function Campo({ field, value, onChange }) {
  const id = `f-${field.id}`
  switch (field.type) {
    case 'texto':
      return <Input id={id} value={value || ''} placeholder={field.placeholder} onChange={e => onChange(e.target.value)} />
    case 'area':
      return <TextArea id={id} value={value || ''} placeholder={field.placeholder} autoSize={{ minRows: 3, maxRows: 12 }} onChange={e => onChange(e.target.value)} />
    case 'select':
      return <Select id={id} value={value || undefined} placeholder="Elegir" onChange={onChange} options={field.options.map(o => ({ value: o, label: o }))} style={{ maxWidth: 420 }} />
    case 'multi':
      return <Checkbox.Group className="chips-group" options={field.options} value={value || []} onChange={onChange} />
    case 'multitexto':
      return <MultiTexto field={field} value={value} onChange={onChange} />
    case 'numero':
      return <InputNumber id={id} value={value ?? null} min={0} onChange={onChange} />
    case 'escala':
      return (
        <Radio.Group value={value} onChange={e => onChange(e.target.value)} optionType="button" buttonStyle="solid">
          {[1, 2, 3, 4, 5].map(n => <Radio.Button key={n} value={n}>{n}</Radio.Button>)}
        </Radio.Group>
      )
    case 'lista':
      return <Lista field={field} value={value} onChange={onChange} />
    default:
      return null
  }
}

export default function FormRenderer({ form, datos = {}, onChange, disabled = false }) {
  const set = (id, v) => onChange({ ...datos, [id]: v })

  return (
    <Form layout="vertical" disabled={disabled} className="form-analisis" onSubmitCapture={e => e.preventDefault()}>
      {camposVisibles(form, datos).map(f => (
        <Form.Item
          key={f.id}
          label={f.label}
          htmlFor={['texto', 'area', 'select', 'numero'].includes(f.type) ? `f-${f.id}` : undefined}
          required={!!f.required}
          extra={f.help}
        >
          <Campo field={f} value={datos[f.id]} onChange={v => set(f.id, v)} />
        </Form.Item>
      ))}
    </Form>
  )
}
