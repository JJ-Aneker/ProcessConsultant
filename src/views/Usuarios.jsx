// Usuarios de la empresa activa: invitar por correo, cambiar el papel (usuario o
// administrador) y sacar a alguien de la empresa. Solo la ven sus administradores.
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { App as AntdApp, Alert, Button, Input, Popconfirm, Result, Select, Spin, Table, Tag, Tooltip } from 'antd'
import { UserAddOutlined, DeleteOutlined } from '@ant-design/icons'
import { api } from '../services/api'
import { useYo } from '../hooks/useYo'
import '../styles/contexto.css'

const fecha = (d) => (d ? new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const ROLES = [
  { value: 'usuario', label: 'Usuario' },
  { value: 'admin', label: 'Administrador' }
]

// Formulario de invitación: lo usan esta pantalla y la de empresas
export function FormInvitar({ onInvitar, rolInicial = 'usuario', textoBoton = 'Invitar' }) {
  const [email, setEmail] = useState('')
  const [nombre, setNombre] = useState('')
  const [rol, setRol] = useState(rolInicial)
  const [ocupado, setOcupado] = useState(false)
  const valido = EMAIL_RE.test(email.trim())

  const enviar = async (e) => {
    e.preventDefault()
    if (!valido || ocupado) return
    setOcupado(true)
    try {
      await onInvitar({ email: email.trim(), nombre: nombre.trim(), rol })
      setEmail(''); setNombre(''); setRol(rolInicial)
    } catch {
      // onInvitar ya ha mostrado el error; el formulario se queda como estaba
    } finally {
      setOcupado(false)
    }
  }

  return (
    <form className="gestion-invitar" onSubmit={enviar} aria-label="Invitar a una persona">
      <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Correo de trabajo" aria-label="Correo" autoComplete="off" style={{ flex: '2 1 220px' }} />
      <Input value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Nombre y apellidos (opcional)" aria-label="Nombre y apellidos" style={{ flex: '2 1 200px' }} />
      <Select value={rol} onChange={setRol} options={ROLES} aria-label="Papel" style={{ flex: '0 0 150px' }} />
      <Button type="primary" htmlType="submit" icon={<UserAddOutlined />} disabled={!valido} loading={ocupado}>{textoBoton}</Button>
    </form>
  )
}

export default function Usuarios() {
  const { message } = AntdApp.useApp()
  const { empresa } = useYo()
  const [lista, setLista] = useState(null)
  const [error, setError] = useState(null)

  const cargar = useCallback(async () => {
    try {
      setLista(await api.miembros())
      setError(null)
    } catch (e) {
      setError(e)
    }
  }, [])

  useEffect(() => { cargar() }, [cargar])

  if (error && !lista) {
    if (error.status === 403) {
      return <Result status="403" title="Solo para administradores" subTitle="Esta pantalla la usan los administradores de la empresa. Si necesitas dar acceso a alguien, pídeselo a uno de ellos." extra={<Link to="/inicio"><Button>Volver al inicio</Button></Link>} />
    }
    return <Alert type="error" showIcon message="No se pudo cargar la lista de usuarios" description={error.message} action={<Button onClick={cargar}>Reintentar</Button>} />
  }
  if (!lista) return <div className="flex-center" style={{ minHeight: 300 }}><Spin size="large" /></div>

  const invitar = async (datos) => {
    try {
      const r = await api.invitarMiembro(datos)
      await cargar()
      message.success(r.invitado
        ? `Invitación enviada a ${r.email}. Elegirá su contraseña desde el correo.`
        : `${r.email} ya tenía cuenta: ya es de ${empresa?.nombre || 'la empresa'}.`)
    } catch (e) {
      message.error(e.message)
      throw e
    }
  }

  const cambiarRol = async (u, rol) => {
    try {
      await api.cambiarRol(u.userId, rol)
      await cargar()
      message.success(`${u.nombre || u.email} ahora es ${rol === 'admin' ? 'administrador' : 'usuario'}.`)
    } catch (e) { message.error(e.message) }
  }

  const quitar = async (u) => {
    try {
      await api.quitarMiembro(u.userId)
      await cargar()
      message.success(`${u.nombre || u.email} ya no es de ${empresa?.nombre || 'la empresa'}.`)
    } catch (e) { message.error(e.message) }
  }

  const admins = lista.filter(u => u.rol === 'admin').length
  const columnas = [
    {
      title: 'Persona', key: 'persona',
      render: (_v, u) => (
        <div className="cell-stack">
          <span className="cell-title">{u.nombre || u.email || u.userId} {u.tuyo && <Tag>Tú</Tag>}</span>
          {u.nombre && <span className="cell-sub">{u.email}</span>}
        </div>
      )
    },
    {
      title: 'Papel', key: 'rol', width: 180,
      render: (_v, u) => {
        const sel = <Select size="small" value={u.rol} options={ROLES} disabled={!!u.bloqueoRol} onChange={v => cambiarRol(u, v)} aria-label={`Papel de ${u.nombre || u.email}`} style={{ width: 150 }} />
        return u.bloqueoRol ? <Tooltip title={u.bloqueoRol}>{sel}</Tooltip> : sel
      }
    },
    { title: 'En la empresa desde', dataIndex: 'desde', key: 'desde', width: 180, render: fecha },
    {
      title: '', key: 'acciones', width: 110, align: 'right',
      render: (_v, u) => u.bloqueoQuitar ? (
        <Tooltip title={u.bloqueoQuitar}><Button type="text" icon={<DeleteOutlined />} disabled>Sacar</Button></Tooltip>
      ) : (
        <Popconfirm
          title={`¿Sacar a ${u.nombre || u.email} de ${empresa?.nombre || 'la empresa'}?`}
          description="Dejará de ver los análisis, la biblioteca y el contexto de la empresa. Sus análisis se quedan en la empresa."
          okText="Sacar" okButtonProps={{ danger: true }} cancelText="Cancelar"
          onConfirm={() => quitar(u)}
        >
          <Button type="text" danger icon={<DeleteOutlined />}>Sacar</Button>
        </Popconfirm>
      )
    }
  ]

  return (
    <div className="contexto admins gestion">
      <div className="header-main">
        <div>
          <h1 className="header-title">Usuarios de {empresa?.nombre || 'la empresa'}</h1>
          <p className="header-subtitle">
            {lista.length} {lista.length === 1 ? 'persona' : 'personas'}, {admins} {admins === 1 ? 'administrador' : 'administradores'}.
            Los administradores editan el <Link to="/contexto">contexto de la compañía</Link>, ven y editan todos los análisis de la empresa y gestionan esta lista.
          </p>
        </div>
      </div>

      <h2 className="gestion-titulo">Invitar a una persona</h2>
      <FormInvitar onInvitar={invitar} />
      <p className="admins-nota">
        Si aún no tiene cuenta, le llega un correo de Nagare para elegir su contraseña. Si ya la tiene (por ejemplo, porque trabaja con otra empresa), se la añade directamente.
        Los cambios pueden tardar unos minutos en notarse en la sesión de la otra persona.
      </p>

      <Table
        rowKey="userId"
        columns={columnas}
        dataSource={lista}
        pagination={{ pageSize: 50, hideOnSinglePage: true }}
        locale={{ emptyText: 'Todavía no hay nadie en la empresa' }}
        className="admins-tabla"
      />
    </div>
  )
}
