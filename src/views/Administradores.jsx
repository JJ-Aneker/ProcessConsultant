// Administradores del contexto de la compañía: quién puede editarlo, restaurar versiones y
// resolver propuestas. Solo la ven y la usan los propios administradores.
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { App as AntdApp, Alert, Button, Popconfirm, Result, Select, Spin, Table, Tag, Tooltip } from 'antd'
import { UserAddOutlined, DeleteOutlined } from '@ant-design/icons'
import { api } from '../services/api'
import '../styles/contexto.css'

const fecha = (d) => (d ? new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
const etiqueta = (u) => (u.nombre ? `${u.nombre} · ${u.email}` : u.email)

export default function Administradores() {
  const { message } = AntdApp.useApp()
  const [admins, setAdmins] = useState(null)
  const [candidatos, setCandidatos] = useState([])
  const [elegido, setElegido] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState(null)

  const cargar = useCallback(async () => {
    try {
      const [a, c] = await Promise.all([api.admins(), api.candidatosAdmin()])
      setAdmins(a)
      setCandidatos(c)
      setError(null)
    } catch (e) {
      setError(e)
    }
  }, [])

  useEffect(() => { cargar() }, [cargar])

  if (error && !admins) {
    if (error.status === 403) {
      return <Result status="403" title="Solo para administradores" subTitle="Esta pantalla la usan los administradores del contexto de la compañía. Si necesitas acceso, pídeselo a uno de ellos." extra={<Link to="/contexto"><Button>Ver el contexto de la compañía</Button></Link>} />
    }
    return <Alert type="error" showIcon message="No se pudo cargar la lista de administradores" description={error.message} action={<Button onClick={cargar}>Reintentar</Button>} />
  }
  if (!admins) return <div className="flex-center" style={{ minHeight: 300 }}><Spin size="large" /></div>

  const anadir = async () => {
    setOcupado(true)
    try {
      await api.anadirAdmin(elegido)
      const u = candidatos.find(c => c.userId === elegido)
      setElegido(null)
      await cargar()
      message.success(`${u?.nombre || u?.email || 'El usuario'} ya es administrador.`)
    } catch (e) { message.error(e.message) } finally { setOcupado(false) }
  }

  const quitar = async (u) => {
    try {
      await api.quitarAdmin(u.userId)
      await cargar()
      message.success(`${u.nombre || u.email} ya no es administrador.`)
    } catch (e) { message.error(e.message) }
  }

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
    { title: 'Administrador desde', dataIndex: 'desde', key: 'desde', width: 190, render: fecha },
    {
      title: '', key: 'acciones', width: 120, align: 'right',
      render: (_v, u) => u.bloqueo ? (
        <Tooltip title={u.bloqueo}><Button type="text" icon={<DeleteOutlined />} disabled>Quitar</Button></Tooltip>
      ) : (
        <Popconfirm
          title={`¿Quitar a ${u.nombre || u.email}?`}
          description="Dejará de poder editar el contexto, restaurar versiones y resolver propuestas."
          okText="Quitar" okButtonProps={{ danger: true }} cancelText="Cancelar"
          onConfirm={() => quitar(u)}
        >
          <Button type="text" danger icon={<DeleteOutlined />}>Quitar</Button>
        </Popconfirm>
      )
    }
  ]

  return (
    <div className="contexto admins">
      <div className="header-main">
        <div>
          <h1 className="header-title">Administradores</h1>
          <p className="header-subtitle">
            Quién puede editar el <Link to="/contexto">contexto de la compañía</Link>, restaurar versiones y resolver las propuestas de cambio.
            Cualquier usuario aprobado puede verlo y proponer cambios.
          </p>
        </div>
      </div>

      <div className="admins-anadir" role="group" aria-label="Añadir un administrador">
        <Select
          showSearch
          allowClear
          value={elegido}
          onChange={setElegido}
          placeholder={candidatos.length ? 'Busca por nombre o correo' : 'Todos los usuarios aprobados ya son administradores'}
          disabled={!candidatos.length}
          options={candidatos.map(c => ({ value: c.userId, label: etiqueta(c) }))}
          filterOption={(q, o) => o.label.toLowerCase().includes(q.toLowerCase())}
          notFoundContent="Ningún usuario aprobado coincide"
          aria-label="Usuario que quieres hacer administrador"
          style={{ flex: 1, minWidth: 260, maxWidth: 480 }}
        />
        <Button type="primary" icon={<UserAddOutlined />} disabled={!elegido} loading={ocupado} onClick={anadir}>Añadir administrador</Button>
      </div>
      <p className="admins-nota">Solo aparecen usuarios con la cuenta aprobada. Los cambios pueden tardar unos minutos en notarse en la sesión de la otra persona.</p>

      <Table
        rowKey="userId"
        columns={columnas}
        dataSource={admins}
        pagination={false}
        locale={{ emptyText: 'No hay administradores' }}
        className="admins-tabla"
      />
    </div>
  )
}
