// Ficha de una empresa (pantalla Empresas, superadministradores): consumo de IA por mes,
// persona y paso, últimas llamadas, límite mensual y perfil de inferencia de Bedrock.
// El coste es una estimación con los precios de lista; la factura real está en AWS.
import { useCallback, useEffect, useState } from 'react'
import { App as AntdApp, Alert, Button, Drawer, InputNumber, Popconfirm, Progress, Select, Spin, Table, Tag, Tooltip } from 'antd'
import { CloudServerOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons'
import { api } from '../services/api'
import { Panel, Barras, Kpis } from '../components/graficos/Graficos'
import { colorSerie } from '../components/graficos/datos'
import '../styles/graficos.css'

const nfUsd = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const nfUsdFino = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'USD', minimumFractionDigits: 4, maximumFractionDigits: 4 })
export const usd = (v) => (v > 0 && v < 0.01 ? nfUsdFino : nfUsd).format(v || 0)
const nf = new Intl.NumberFormat('es-ES')
const tokens = (n) => (n >= 1e6 ? `${(n / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} M` : n >= 1e3 ? `${Math.round(n / 1e3).toLocaleString('es-ES')} k` : nf.format(n || 0))
const nombreMes = (m, largo = false) => new Date(`${m}T12:00:00Z`).toLocaleDateString('es-ES', { month: largo ? 'long' : 'short', year: 'numeric', timeZone: 'UTC' })
const hora = (d) => new Date(d).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

// Nombre de cada llamada (los pasos de las herramientas sueltas usan los mismos)
const PASOS = {
  captura: 'Captura del proceso',
  diagnostico: 'Diagnóstico',
  optimizacion: 'Optimización',
  control: 'Checklist de control',
  sop: 'SOP',
  informe: 'Informe ejecutivo',
  extraccion: 'Asistente · documento',
  entrevista: 'Asistente · entrevista'
}
const RESULTADO = { ok: null, validacion: <Tag color="warning">Respuesta no válida</Tag>, error: <Tag color="error">Error</Tag> }

// Últimos 12 meses, para elegir
const ultimosMeses = (actual) => Array.from({ length: 12 }, (_, i) => {
  const d = new Date(`${actual}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - i)
  return d.toISOString().slice(0, 10)
})

function Limite({ ficha, recargar }) {
  const { message } = AntdApp.useApp()
  const [valor, setValor] = useState(ficha.limite)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => { setValor(ficha.limite) }, [ficha.limite])

  const guardar = async (limite) => {
    setOcupado(true)
    try {
      await api.actualizarEmpresa(ficha.empresa.id, { limite })
      message.success(limite === null ? 'Sin límite mensual.' : `Límite mensual: ${usd(limite)}.`)
      recargar()
    } catch (e) { message.error(e.message) } finally { setOcupado(false) }
  }

  return (
    <div className="ficha-bloque">
      <h3 className="ficha-titulo">Límite mensual</h3>
      <p className="ficha-nota">Al llegar al límite, la IA deja de responder en esta empresa hasta el mes siguiente y sus usuarios ven un aviso. Se cuenta con el coste estimado.</p>
      <div className="ficha-fila">
        <InputNumber value={valor} onChange={setValor} min={0} max={100000} step={10} precision={2} addonAfter="USD / mes" placeholder="Sin límite" aria-label="Límite mensual en dólares" style={{ width: 220 }} />
        <Button type="primary" onClick={() => guardar(valor ?? null)} loading={ocupado} disabled={valor === ficha.limite}>Guardar</Button>
        {ficha.limite !== null && <Button onClick={() => guardar(null)} disabled={ocupado}>Quitar el límite</Button>}
      </div>
    </div>
  )
}

function Perfil({ ficha, recargar }) {
  const { message } = AntdApp.useApp()
  const [ocupado, setOcupado] = useState(false)
  const p = ficha.perfil

  const crear = async () => {
    setOcupado(true)
    try {
      await api.crearPerfilEmpresa(ficha.empresa.id)
      message.success('Perfil de inferencia creado. Las próximas llamadas de la empresa irán por él.')
      recargar()
    } catch (e) { message.error(e.message) } finally { setOcupado(false) }
  }
  const quitar = async () => {
    setOcupado(true)
    try {
      await api.quitarPerfilEmpresa(ficha.empresa.id)
      message.success('Perfil quitado. La empresa vuelve a usar el modelo de Nagare.')
      recargar()
    } catch (e) { message.error(e.message) } finally { setOcupado(false) }
  }

  return (
    <div className="ficha-bloque">
      <h3 className="ficha-titulo">Perfil de inferencia en AWS</h3>
      <p className="ficha-nota">
        Con un perfil propio, las llamadas de la empresa van por él y llevan la etiqueta <code>nagare-empresa={ficha.empresa.id}</code>:
        en la factura de AWS (Cost Explorer) su gasto sale separado, con importes reales. La etiqueta hay que activarla una vez en Billing → Cost allocation tags.
      </p>
      {p ? (
        <>
          {p.vigente
            ? <Alert type="success" showIcon message={`Activo · ${p.modelo}`} description={<code className="ficha-arn">{p.arn}</code>} />
            : <Alert type="warning" showIcon message={`Creado para ${p.modelo}, pero ahora se usa ${ficha.modeloActual}`} description="Mientras tanto, las llamadas van por el modelo de Nagare. Vuelve a crearlo para el modelo actual." />}
          <div className="ficha-fila" style={{ marginTop: 10 }}>
            <Button icon={<ReloadOutlined />} onClick={crear} loading={ocupado}>Volver a crearlo</Button>
            <Popconfirm title="¿Quitar el perfil?" description="Se borra en AWS y las llamadas vuelven a ir por el modelo de Nagare. El consumo registrado no se pierde." okText="Quitar" okButtonProps={{ danger: true }} cancelText="Cancelar" onConfirm={quitar}>
              <Button danger icon={<DeleteOutlined />} disabled={ocupado}>Quitar</Button>
            </Popconfirm>
          </div>
        </>
      ) : (
        <div className="ficha-fila">
          <span className="ficha-nota" style={{ margin: 0 }}>Sin perfil: usa el modelo de Nagare ({ficha.modeloActual}).</span>
          <Button type="primary" icon={<CloudServerOutlined />} onClick={crear} loading={ocupado}>Crear perfil</Button>
        </div>
      )}
    </div>
  )
}

export default function FichaEmpresa({ empresa, cerrar, cambiada }) {
  const [mes, setMes] = useState(null)
  const [ficha, setFicha] = useState(null)
  const [error, setError] = useState(null)

  const cargar = useCallback(async () => {
    if (!empresa) return
    try {
      setFicha(await api.consumoEmpresa(empresa.id, mes))
      setError(null)
    } catch (e) { setError(e) }
  }, [empresa, mes])

  useEffect(() => { setFicha(null); cargar() }, [cargar])
  useEffect(() => { if (!empresa) { setMes(null); setFicha(null) } }, [empresa])

  const recargar = () => { cargar(); cambiada?.() }
  const t = ficha?.total
  const delMesActual = ficha && ficha.mes === ficha.mesActual
  const uso = ficha?.limite ? Math.min(100, (t.coste_usd / ficha.limite) * 100) : null

  return (
    <Drawer open={!!empresa} onClose={cerrar} width={760} destroyOnClose
      title={empresa ? `Ficha de ${empresa.nombre}` : ''}
      extra={ficha && (
        <Select value={ficha.mes} onChange={setMes} style={{ width: 170 }} aria-label="Mes"
          options={ultimosMeses(ficha.mesActual).map(m => ({ value: m, label: nombreMes(m, true) }))} />
      )}>
      {error && !ficha && <Alert type="error" showIcon message="No se pudo cargar la ficha" description={error.message} action={<Button onClick={cargar}>Reintentar</Button>} />}
      {!ficha && !error && <div className="flex-center" style={{ minHeight: 240 }}><Spin /></div>}
      {ficha && (
        <div className="ficha">
          <h3 className="ficha-titulo">Consumo de IA · {nombreMes(ficha.mes, true)}</h3>
          <Kpis items={[
            { label: 'Coste estimado', valor: usd(t.coste_usd), sub: 'Precios de lista de Bedrock' },
            { label: 'Llamadas', valor: nf.format(t.llamadas), sub: t.fallidas ? `${t.fallidas} sin respuesta válida` : 'Todas con respuesta válida', tono: undefined },
            { label: 'Tokens', valor: tokens(t.tokens_in + t.tokens_out), sub: `${tokens(t.tokens_in)} de entrada · ${tokens(t.tokens_out)} de salida` },
            { label: 'Límite', valor: ficha.limite === null ? 'Sin límite' : usd(ficha.limite), sub: ficha.limite === null ? 'Ponlo abajo' : `${Math.round(uso)} % usado` }
          ]} />
          {ficha.limite !== null && delMesActual && (
            <Progress percent={Math.round(uso)} status={uso >= 100 ? 'exception' : 'normal'} strokeColor={uso >= 80 && uso < 100 ? 'var(--accent-warning)' : undefined}
              format={() => `${usd(t.coste_usd)} de ${usd(ficha.limite)}`} aria-label="Consumo del límite mensual" />
          )}

          <Panel titulo="Últimos 6 meses" sub="Coste estimado de cada mes">
            <Barras formato={usd} items={ficha.porMes.map(m => ({
              key: m.mes, label: nombreMes(m.mes), valor: m.coste_usd, color: colorSerie(0),
              sub: `${nf.format(m.llamadas)} ${m.llamadas === 1 ? 'llamada' : 'llamadas'}`,
              detalle: `${tokens(m.tokens_in)} tokens de entrada · ${tokens(m.tokens_out)} de salida`
            }))} destacar={it => it.key === ficha.mes} />
          </Panel>

          {t.llamadas > 0 ? (
            <div className="ficha-dos">
              <Panel titulo="Por persona">
                <Barras formato={usd} items={ficha.porPersona.slice(0, 12).map(p => ({ key: p.clave, label: p.clave, valor: p.coste_usd, color: colorSerie(1), sub: `${p.llamadas}`, detalle: `${p.llamadas} llamadas · ${tokens(p.tokens_in + p.tokens_out)} tokens` }))} />
              </Panel>
              <Panel titulo="Por paso">
                <Barras formato={usd} items={ficha.porPaso.map(p => ({ key: p.clave, label: PASOS[p.clave] || p.clave, valor: p.coste_usd, color: colorSerie(2), sub: `${p.llamadas}`, detalle: `${p.llamadas} llamadas · ${tokens(p.tokens_in + p.tokens_out)} tokens` }))} />
              </Panel>
            </div>
          ) : (
            <p className="ficha-nota">Sin llamadas a la IA en {nombreMes(ficha.mes, true)}.</p>
          )}

          {ficha.ultimas.length > 0 && (
            <>
              <h3 className="ficha-titulo">Últimas llamadas</h3>
              <Table size="small" rowKey={(r) => r.created_at + r.paso} pagination={false} dataSource={ficha.ultimas} scroll={{ x: 'max-content' }}
                columns={[
                  { title: 'Cuándo', dataIndex: 'created_at', key: 'f', width: 120, render: hora },
                  { title: 'Persona', dataIndex: 'email', key: 'e', ellipsis: true },
                  { title: 'Paso', dataIndex: 'paso', key: 'p', render: (v, r) => <>{PASOS[v] || v} {RESULTADO[r.resultado]}</> },
                  { title: 'Tokens', key: 't', align: 'right', width: 90, render: (_v, r) => <Tooltip title={`${nf.format(r.tokens_in)} entrada · ${nf.format(r.tokens_out)} salida`}>{tokens(r.tokens_in + r.tokens_out)}</Tooltip> },
                  { title: 'Coste', dataIndex: 'coste_usd', key: 'c', align: 'right', width: 90, render: usd },
                  { title: '', dataIndex: 'perfil', key: 'pf', width: 40, render: v => (v ? <Tooltip title="Por el perfil de la empresa"><CloudServerOutlined /></Tooltip> : null) }
                ]} />
            </>
          )}

          <Limite ficha={ficha} recargar={recargar} />
          <Perfil ficha={ficha} recargar={recargar} />
        </div>
      )}
    </Drawer>
  )
}
