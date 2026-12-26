// Configuración de la empresa activa: lo que la IA debe saber siempre (de quién depende,
// qué herramientas de IA tiene aprobadas), las listas de los formularios y los datos del
// documento Word. La ven todos; la cambian los administradores.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { App as AntdApp, Alert, Button, Input, Popconfirm, Select, Spin, Tag } from 'antd'
import { SaveOutlined, UndoOutlined } from '@ant-design/icons'
import { api } from '../services/api'
import '../styles/contexto.css'

const { TextArea } = Input

// Campos de la pantalla, en orden. «lista»: se escribe una opción por línea o con Intro.
const GRUPOS = [
  {
    titulo: 'Lo que la IA tiene en cuenta',
    nota: 'Se añade a las instrucciones de cada análisis. Lo detallado (organización, sistemas, normas) va en el contexto de la compañía.',
    campos: [
      { k: 'descripcion', label: 'Quién es la empresa', ayuda: 'Una frase. Vacía, la IA solo usa el nombre.', tipo: 'texto', placeholder: 'Por ejemplo: distribuidora de material eléctrico con 12 delegaciones en España' },
      { k: 'matriz', label: 'De quién depende', ayuda: 'Grupo, matriz o sede regional cuyas normas o aprobaciones cuentan. Aparece en los formularios y en los resultados («Requiere …»). Vacío si no hay.', tipo: 'linea', placeholder: 'Por ejemplo: Grupo Acme' },
      { k: 'herramientasIa', label: 'Herramientas de IA aprobadas', ayuda: 'La IA las propone como «aprobadas»; cualquier otra, como «requiere aprobación». Vacío: ninguna aprobada.', tipo: 'linea', placeholder: 'Por ejemplo: Microsoft Copilot (en Outlook, Teams, Word o Excel)' },
      { k: 'consideraciones', label: 'Que la IA tenga siempre en cuenta', ayuda: 'Un punto por línea.', tipo: 'lista' }
    ]
  },
  {
    titulo: 'Listas de los formularios',
    nota: '«Otra» se añade sola al final de cada lista, salvo en países. Los análisis ya hechos conservan lo que se eligió.',
    campos: [
      { k: 'areas', label: 'Áreas de negocio', tipo: 'lista' },
      { k: 'funciones', label: 'Funciones', tipo: 'lista' },
      { k: 'paises', label: 'Países', tipo: 'lista' },
      { k: 'sistemas', label: 'Sistemas', ayuda: 'Las aplicaciones con las que se trabaja: ERP, CRM, gestor documental…', tipo: 'lista' },
      { k: 'herramientas', label: 'Herramientas disponibles para mejorar', tipo: 'lista' }
    ]
  },
  {
    titulo: 'Documento Word',
    campos: [
      { k: 'razonSocial', label: 'Razón social', ayuda: 'En el pie y la contraportada. Vacía: el nombre de la empresa.', tipo: 'linea' },
      { k: 'direccion', label: 'Dirección', tipo: 'linea' },
      { k: 'web', label: 'Web', tipo: 'linea' }
    ]
  }
]
const CLAVES = GRUPOS.flatMap(g => g.campos.map(c => c.k))

const sinOtra = (lista, k) => (k === 'consideraciones' || k === 'paises' ? lista : lista.filter(x => x !== 'Otra'))
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function Campo({ campo, valor, onChange, readOnly, cambiado }) {
  const id = `cfg-${campo.k}`
  let control
  if (campo.tipo === 'lista') {
    control = readOnly
      ? <div className="cfg-tags">{valor.length ? valor.map(v => <Tag key={v}>{v}</Tag>) : <span className="cfg-vacio">Ninguno</span>}</div>
      : campo.k === 'consideraciones'
        ? <TextArea id={id} value={valor.join('\n')} onChange={e => onChange(e.target.value.split('\n'))} autoSize={{ minRows: 2, maxRows: 8 }} />
        : <Select id={id} mode="tags" value={valor} onChange={onChange} open={false} tokenSeparators={['\n']} placeholder="Escribe una opción y pulsa Intro" style={{ width: '100%' }} aria-label={campo.label} />
  } else if (readOnly) {
    control = <p className="cfg-valor">{valor || <span className="cfg-vacio">Sin indicar</span>}</p>
  } else if (campo.tipo === 'texto') {
    control = <TextArea id={id} value={valor} onChange={e => onChange(e.target.value)} placeholder={campo.placeholder} autoSize={{ minRows: 2, maxRows: 5 }} maxLength={600} />
  } else {
    control = <Input id={id} value={valor} onChange={e => onChange(e.target.value)} placeholder={campo.placeholder} maxLength={600} />
  }
  return (
    <div className="cfg-campo">
      <label htmlFor={id} className="cfg-label">{campo.label}{cambiado && <Tag className="cfg-propio">Propio de la empresa</Tag>}</label>
      {campo.ayuda && <p className="cfg-ayuda">{campo.ayuda}</p>}
      {control}
    </div>
  )
}

export default function ConfiguracionEmpresa() {
  const { message } = AntdApp.useApp()
  const [datos, setDatos] = useState(null)
  const [borrador, setBorrador] = useState(null)
  const [error, setError] = useState(null)
  const [guardando, setGuardando] = useState(false)

  const desde = (r) => Object.fromEntries(CLAVES.map(k => [k, Array.isArray(r.config[k]) ? sinOtra(r.config[k], k) : (r.config[k] || '')]))

  const cargar = useCallback(async () => {
    try {
      const r = await api.configEmpresa()
      setDatos(r)
      setBorrador(desde(r))
      setError(null)
    } catch (e) { setError(e) }
  }, [])
  useEffect(() => { cargar() }, [cargar])

  const original = useMemo(() => (datos ? desde(datos) : null), [datos])
  const sucio = borrador && original && !igual(borrador, original)

  if (error && !datos) return <Alert type="error" showIcon message="No se pudo cargar la configuración" description={error.message} action={<Button onClick={cargar}>Reintentar</Button>} />
  if (!datos) return <div className="flex-center" style={{ minHeight: 300 }}><Spin size="large" /></div>

  const readOnly = !datos.puedeEditar
  const set = (k) => (v) => setBorrador(b => ({ ...b, [k]: v }))

  // La app se recarga para que formularios e informes usen la configuración nueva
  const recargar = () => window.setTimeout(() => window.location.reload(), 900)

  const guardar = async () => {
    setGuardando(true)
    try {
      const limpio = Object.fromEntries(Object.entries(borrador).map(([k, v]) => [k, Array.isArray(v) ? v.map(x => x.trim()).filter(Boolean) : v]))
      const r = await api.guardarConfigEmpresa(limpio)
      setDatos(r); setBorrador(desde(r))
      message.success('Configuración guardada. Se aplica a los análisis que se lancen a partir de ahora.')
      recargar()
    } catch (e) {
      message.error(e.message)
    } finally { setGuardando(false) }
  }

  const restablecer = async () => {
    setGuardando(true)
    try {
      const r = await api.guardarConfigEmpresa({})
      setDatos(r); setBorrador(desde(r))
      message.success('Configuración restablecida.')
      recargar()
    } catch (e) {
      message.error(e.message)
    } finally { setGuardando(false) }
  }

  const cambiados = new Set(datos.cambiados)

  return (
    <div className="contexto gestion cfg">
      <div className="header-main">
        <div>
          <h1 className="header-title">Configuración de {datos.empresa.nombre}</h1>
          <p className="header-subtitle">
            Las listas de los formularios y lo que la IA tiene siempre presente. Cómo funciona la empresa por dentro se describe en el <Link to="/contexto">contexto de la compañía</Link>.
          </p>
        </div>
        {!readOnly && (
          <div className="cfg-acciones">
            {cambiados.size > 0 && (
              <Popconfirm title="¿Volver a la configuración inicial?" description="Se pierden los cambios propios de la empresa." okText="Restablecer" cancelText="Cancelar" onConfirm={restablecer}>
                <Button icon={<UndoOutlined />} disabled={guardando}>Restablecer</Button>
              </Popconfirm>
            )}
            <Button type="primary" icon={<SaveOutlined />} onClick={guardar} loading={guardando} disabled={!sucio}>Guardar</Button>
          </div>
        )}
      </div>

      {readOnly && <Alert type="info" showIcon message="Solo los administradores de la empresa cambian esta configuración." style={{ marginBottom: 16 }} />}

      {GRUPOS.map(g => (
        <section key={g.titulo} className="cfg-grupo" aria-labelledby={`cfg-${g.titulo}`}>
          <h2 id={`cfg-${g.titulo}`} className="gestion-titulo">{g.titulo}</h2>
          {g.nota && <p className="cfg-ayuda">{g.nota}</p>}
          {g.campos.map(c => (
            <Campo key={c.k} campo={c} valor={borrador[c.k]} onChange={set(c.k)} readOnly={readOnly} cambiado={cambiados.has(c.k)} />
          ))}
        </section>
      ))}
    </div>
  )
}
