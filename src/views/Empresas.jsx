// Gestión de la plataforma (solo superadministradores): solicitudes de acceso pendientes y
// empresas (crear con su primer administrador, renombrar, activar o desactivar, entrar).
import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { App as AntdApp, Alert, Button, Form, Input, Modal, Popconfirm, Result, Select, Spin, Switch, Table, Tag, Tooltip } from 'antd'
import { PlusOutlined, LoginOutlined, EditOutlined, CheckOutlined, CloseOutlined, UserAddOutlined, DashboardOutlined, CloudServerOutlined } from '@ant-design/icons'
import { api, setEmpresa } from '../services/api'
import { useYo } from '../hooks/useYo'
import { avisoSalida } from '../utils/salidaSinGuardar'
import { FormInvitar } from './Usuarios'
import FichaEmpresa, { usd } from './FichaEmpresa'
import '../styles/contexto.css'

const fecha = (d) => (d ? new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

// «Acme Iberia, S.A.» → «acme-iberia-sa»
export const slugEmpresa = (s) => String(s || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '')

function Solicitudes({ solicitudes, empresas, recargar }) {
  const { message } = AntdApp.useApp()
  const [eleccion, setEleccion] = useState({})
  const activas = empresas.filter(e => e.activa)

  const asignar = async (s) => {
    const elegida = eleccion[s.userId] || {}
    if (!elegida.empresa) return message.warning('Elige la empresa.')
    try {
      await api.asignarSolicitud(s.userId, { empresa: elegida.empresa, rol: elegida.rol || 'usuario' })
      message.success(`${s.nombre || s.email} ya tiene acceso a ${empresas.find(e => e.id === elegida.empresa)?.nombre}.`)
      recargar()
    } catch (e) { message.error(e.message) }
  }
  const rechazar = async (s) => {
    try {
      await api.rechazarSolicitud(s.userId)
      message.success(`Solicitud de ${s.email} rechazada.`)
      recargar()
    } catch (e) { message.error(e.message) }
  }
  const poner = (id, campo, valor) => setEleccion(p => ({ ...p, [id]: { ...p[id], [campo]: valor } }))

  return (
    <Table
      rowKey="userId"
      dataSource={solicitudes}
      pagination={false}
      className="admins-tabla"
      columns={[
        {
          title: 'Persona', key: 'persona',
          render: (_v, s) => (
            <div className="cell-stack">
              <span className="cell-title">{s.nombre || s.email}</span>
              {s.nombre && <span className="cell-sub">{s.email}</span>}
            </div>
          )
        },
        { title: 'Empresa que indica', key: 'empresa', render: (_v, s) => s.empresa || <span className="cell-muted">—</span> },
        { title: 'Fecha', dataIndex: 'fecha', key: 'fecha', width: 120, render: fecha },
        {
          title: 'Dar acceso a', key: 'asignar', width: 420,
          render: (_v, s) => (
            <div className="gestion-fila">
              <Select size="small" placeholder="Empresa" value={eleccion[s.userId]?.empresa} onChange={v => poner(s.userId, 'empresa', v)}
                options={activas.map(e => ({ value: e.id, label: e.nombre }))} style={{ width: 170 }} aria-label={`Empresa para ${s.email}`} />
              <Select size="small" value={eleccion[s.userId]?.rol || 'usuario'} onChange={v => poner(s.userId, 'rol', v)}
                options={[{ value: 'usuario', label: 'Usuario' }, { value: 'admin', label: 'Administrador' }]} style={{ width: 130 }} aria-label={`Papel para ${s.email}`} />
              <Tooltip title="Dar acceso"><Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => asignar(s)} aria-label={`Dar acceso a ${s.email}`} /></Tooltip>
              <Popconfirm title={`¿Rechazar la solicitud de ${s.email}?`} description="Se borra su cuenta. Podrá volver a solicitar acceso." okText="Rechazar" okButtonProps={{ danger: true }} cancelText="Cancelar" onConfirm={() => rechazar(s)}>
                <Tooltip title="Rechazar"><Button size="small" danger icon={<CloseOutlined />} aria-label={`Rechazar a ${s.email}`} /></Tooltip>
              </Popconfirm>
            </div>
          )
        }
      ]}
    />
  )
}

function NuevaEmpresa({ abierta, cerrar, creada }) {
  const { message } = AntdApp.useApp()
  const [form] = Form.useForm()
  const [idTocado, setIdTocado] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  const guardar = async () => {
    const v = await form.validateFields()
    setOcupado(true)
    try {
      const r = await api.crearEmpresa({ id: v.id, nombre: v.nombre.trim(), adminEmail: v.adminEmail?.trim() || undefined, adminNombre: v.adminNombre?.trim() || undefined })
      if (r.aviso) message.warning(r.aviso, 8)
      else message.success(r.admin
        ? `${r.nombre} creada. ${r.admin.invitado ? `Invitación enviada a ${r.admin.email}.` : `${r.admin.email} ya tenía cuenta: es su administrador.`}`
        : `${r.nombre} creada. Añade su primer administrador desde la lista.`)
      form.resetFields(); setIdTocado(false)
      creada()
    } catch (e) {
      message.error(e.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Modal open={abierta} title="Nueva empresa" okText="Crear empresa" cancelText="Cancelar" onOk={guardar} confirmLoading={ocupado}
      onCancel={() => { form.resetFields(); setIdTocado(false); cerrar() }} destroyOnClose>
      <Form form={form} layout="vertical" requiredMark={false}
        onValuesChange={(c) => { if ('nombre' in c && !idTocado) form.setFieldsValue({ id: slugEmpresa(c.nombre) }) }}>
        <Form.Item name="nombre" label="Nombre" rules={[{ required: true, min: 2, max: 120, message: 'Escribe el nombre (de 2 a 120 caracteres).' }]}>
          <Input placeholder="Acme Iberia" autoFocus />
        </Form.Item>
        <Form.Item name="id" label="Identificador" extra="Minúsculas, números y guiones. No se puede cambiar después."
          rules={[{ required: true, message: 'Escribe el identificador.' }, { pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: 'Solo minúsculas, números y guiones (por ejemplo, «acme-iberia»).' }, { max: 60 }]}>
          <Input placeholder="acme-iberia" onChange={() => setIdTocado(true)} />
        </Form.Item>
        <p className="gestion-titulo-modal">Primer administrador (opcional)</p>
        <Form.Item name="adminEmail" label="Correo" rules={[{ type: 'email', message: 'Revisa el correo.' }]}>
          <Input type="email" placeholder="persona@acme.com" />
        </Form.Item>
        <Form.Item name="adminNombre" label="Nombre y apellidos">
          <Input placeholder="Opcional" />
        </Form.Item>
        <p className="admins-nota">Si no tiene cuenta, recibe un correo de Nagare para elegir su contraseña. Él podrá invitar al resto desde «Usuarios».</p>
      </Form>
    </Modal>
  )
}

export default function Empresas() {
  const { message, modal } = AntdApp.useApp()
  const { superadmin, empresa: activa } = useYo()
  const [empresas, setEmpresas] = useState(null)
  const [solicitudes, setSolicitudes] = useState([])
  const [error, setError] = useState(null)
  const [nueva, setNueva] = useState(false)
  const [renombrando, setRenombrando] = useState(null)
  const [invitandoEn, setInvitandoEn] = useState(null)
  // La ficha abierta va en la dirección (?ficha=<id>), para poder enlazarla
  const [params, setParams] = useSearchParams()
  const enFicha = empresas?.find(e => e.id === params.get('ficha')) || null
  const setEnFicha = (e) => setParams(e ? { ficha: e.id } : {}, { replace: true })

  const cargar = useCallback(async () => {
    try {
      const [e, s] = await Promise.all([api.empresasPlataforma(), api.solicitudes()])
      setEmpresas(e); setSolicitudes(s); setError(null)
    } catch (e) { setError(e) }
  }, [])

  useEffect(() => { if (superadmin) cargar() }, [cargar, superadmin])

  if (!superadmin || error?.status === 403) {
    return <Result status="403" title="Solo para superadministradores" subTitle="Esta pantalla sirve para gestionar las empresas de Nagare." extra={<Link to="/inicio"><Button>Volver al inicio</Button></Link>} />
  }
  if (error && !empresas) return <Alert type="error" showIcon message="No se pudieron cargar las empresas" description={error.message} action={<Button onClick={cargar}>Reintentar</Button>} />
  if (!empresas) return <div className="flex-center" style={{ minHeight: 300 }}><Spin size="large" /></div>

  const cambiar = async (e, cambios, texto) => {
    try {
      await api.actualizarEmpresa(e.id, cambios)
      message.success(texto)
      cargar()
    } catch (err) { message.error(err.message) }
  }

  const entrar = (e) => {
    const ir = () => { setEmpresa(e.id); window.location.assign('/usuarios') }
    const aviso = avisoSalida()
    if (!aviso) return ir()
    modal.confirm({ title: 'Tienes cambios sin guardar', content: aviso, okText: 'Salir sin guardar', okButtonProps: { danger: true }, cancelText: 'Seguir editando', onOk: ir })
  }

  const invitar = async (datos) => {
    try {
      const r = await api.anadirAEmpresa(invitandoEn.id, datos)
      message.success(r.invitado ? `Invitación enviada a ${r.email}.` : `${r.email} ya tenía cuenta: ya es de ${invitandoEn.nombre}.`)
      setInvitandoEn(null)
      cargar()
    } catch (e) { message.error(e.message); throw e }
  }

  const columnas = [
    {
      title: 'Empresa', key: 'nombre',
      render: (_v, e) => (
        <div className="cell-stack">
          <span className="cell-title">
            <Button type="link" className="gestion-enlace" onClick={() => setEnFicha(e)}>{e.nombre}</Button>
            {' '}{activa?.id === e.id && <Tag>Activa ahora</Tag>} {!e.activa && <Tag color="default">Desactivada</Tag>}
          </span>
          <span className="cell-sub">{e.id} · desde {fecha(e.creada)}</span>
        </div>
      )
    },
    { title: 'Personas', dataIndex: 'usuarios', key: 'usuarios', width: 100, align: 'right' },
    {
      title: 'Admins', dataIndex: 'administradores', key: 'administradores', width: 90, align: 'right',
      render: (v) => v || <Tooltip title="Sin administradores: añade uno"><Tag color="warning">0</Tag></Tooltip>
    },
    { title: 'Análisis', dataIndex: 'analisis', key: 'analisis', width: 90, align: 'right' },
    {
      title: 'IA este mes', key: 'consumo', width: 150, align: 'right',
      render: (_v, e) => {
        const pct = e.limite ? (e.consumoMes.coste_usd / e.limite) * 100 : null
        return (
          <button type="button" className="gestion-consumo gestion-enlace-bloque" onClick={() => setEnFicha(e)} aria-label={`Consumo de ${e.nombre}`}>
            <span>{usd(e.consumoMes.coste_usd)} {e.perfil && <Tooltip title="Con perfil de inferencia propio"><CloudServerOutlined /></Tooltip>}</span>
            <span className="cell-sub">
              {e.consumoMes.llamadas} {e.consumoMes.llamadas === 1 ? 'llamada' : 'llamadas'}
              {pct !== null && <> · {pct >= 100 ? <Tag color="error">Límite</Tag> : `${Math.round(pct)} % del límite`}</>}
            </span>
          </button>
        )
      }
    },
    {
      title: 'Activa', key: 'activa', width: 90, align: 'center',
      render: (_v, e) => (
        <Popconfirm
          title={e.activa ? `¿Desactivar ${e.nombre}?` : `¿Activar ${e.nombre}?`}
          description={e.activa ? 'Nadie podrá entrar en ella. No se borra nada: se puede volver a activar.' : 'Sus miembros podrán volver a entrar.'}
          okText={e.activa ? 'Desactivar' : 'Activar'} okButtonProps={{ danger: e.activa }} cancelText="Cancelar"
          onConfirm={() => cambiar(e, { activa: !e.activa }, e.activa ? `${e.nombre} desactivada.` : `${e.nombre} activada.`)}
        >
          <Switch size="small" checked={e.activa} aria-label={`${e.nombre} activa`} />
        </Popconfirm>
      )
    },
    {
      title: '', key: 'acciones', width: 190, align: 'right',
      render: (_v, e) => (
        <span style={{ display: 'inline-flex', gap: 2 }}>
          <Tooltip title="Ficha: consumo, límite y perfil"><Button type="text" icon={<DashboardOutlined />} onClick={() => setEnFicha(e)} aria-label={`Ficha de ${e.nombre}`} /></Tooltip>
          <Tooltip title="Añadir una persona"><Button type="text" icon={<UserAddOutlined />} onClick={() => setInvitandoEn(e)} aria-label={`Añadir una persona a ${e.nombre}`} /></Tooltip>
          <Tooltip title="Renombrar"><Button type="text" icon={<EditOutlined />} onClick={() => setRenombrando({ ...e, nuevo: e.nombre })} aria-label={`Renombrar ${e.nombre}`} /></Tooltip>
          <Tooltip title={e.activa ? 'Entrar y gestionar sus usuarios' : 'Actívala para entrar'}>
            <Button type="text" icon={<LoginOutlined />} disabled={!e.activa} onClick={() => entrar(e)} aria-label={`Entrar en ${e.nombre}`} />
          </Tooltip>
        </span>
      )
    }
  ]

  return (
    <div className="contexto admins gestion gestion-ancha">
      <div className="header-main">
        <div>
          <h1 className="header-title">Empresas</h1>
          <p className="header-subtitle">
            Las empresas que usan Nagare. Cada una ve solo lo suyo: análisis, biblioteca, contexto y portadas.
            Como superadministrador puedes entrar en cualquiera, como administrador.
          </p>
        </div>
        <div className="header-actions">
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setNueva(true)}>Nueva empresa</Button>
        </div>
      </div>

      {solicitudes.length > 0 && (
        <>
          <h2 className="gestion-titulo">Solicitudes de acceso · {solicitudes.length}</h2>
          <p className="admins-nota">Personas que han pedido acceso desde la web. Dales acceso a su empresa o rechaza la solicitud.</p>
          <Solicitudes solicitudes={solicitudes} empresas={empresas} recargar={cargar} />
        </>
      )}

      <h2 className="gestion-titulo">Empresas · {empresas.length}</h2>
      <Table rowKey="id" columns={columnas} dataSource={empresas} pagination={false} className="admins-tabla" />

      <FichaEmpresa empresa={enFicha} cerrar={() => setEnFicha(null)} cambiada={cargar} />

      <NuevaEmpresa abierta={nueva} cerrar={() => setNueva(false)} creada={() => { setNueva(false); cargar() }} />

      <Modal open={!!renombrando} title={`Renombrar ${renombrando?.nombre || ''}`} okText="Guardar" cancelText="Cancelar"
        okButtonProps={{ disabled: !renombrando || renombrando.nuevo.trim().length < 2 || renombrando.nuevo.trim() === renombrando.nombre }}
        onCancel={() => setRenombrando(null)}
        onOk={async () => { const e = renombrando; setRenombrando(null); await cambiar(e, { nombre: e.nuevo.trim() }, `Ahora se llama ${e.nuevo.trim()}.`) }}>
        <Input value={renombrando?.nuevo || ''} onChange={ev => setRenombrando(r => ({ ...r, nuevo: ev.target.value }))} maxLength={120} aria-label="Nombre nuevo" />
        <p className="admins-nota">El identificador ({renombrando?.id}) no cambia.</p>
      </Modal>

      <Modal open={!!invitandoEn} title={`Añadir una persona a ${invitandoEn?.nombre || ''}`} footer={null} onCancel={() => setInvitandoEn(null)} destroyOnClose width={720}>
        <FormInvitar onInvitar={invitar} rolInicial={invitandoEn?.administradores ? 'usuario' : 'admin'} textoBoton="Añadir" />
        <p className="admins-nota">Si no tiene cuenta, recibe un correo de Nagare para elegir su contraseña. Para ver o cambiar quién está en la empresa, entra en ella y abre «Usuarios».</p>
      </Modal>
    </div>
  )
}
