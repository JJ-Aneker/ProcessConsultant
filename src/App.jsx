import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Layout, Menu, Dropdown, Spin, Result, App as AntdApp } from 'antd'
import {
  HomeOutlined,
  FolderOpenOutlined,
  BgColorsOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  SunOutlined,
  MoonOutlined,
  FileTextOutlined,
  CheckOutlined,
  BookOutlined,
  QuestionCircleOutlined,
  BankOutlined,
  TeamOutlined,
  ApartmentOutlined,
  ControlOutlined
} from '@ant-design/icons'
import { useTheme } from './hooks/useTheme'
import { YoContext } from './hooks/useYo'
import { api, getUsuario, setUsuario, getEmpresa, setEmpresa } from './services/api'
import { fijarEmpresaActiva } from './config/empresaActiva'
import { EMAIL_CONTACTO } from './pages/Landing/Marca'
import { supabase, supabaseActivo } from './services/supabaseClient'
import './styles/design-tokens.css'
import './styles/analizador.css'

import Home from './views/Home'
import Expedientes from './views/Expedientes'
import Expediente from './views/Expediente'
import Biblioteca from './views/Biblioteca'
import Consulta from './views/Consulta'
import { LISTA_HERRAMIENTAS, HERRAMIENTAS } from './config/herramientas'
import Landing from './pages/Landing/Landing'
import Entrar, { rutaSegura } from './pages/Acceso/Entrar'
import CrearCuenta from './pages/Acceso/CrearCuenta'
import { Recuperar, NuevaContrasena } from './pages/Acceso/Recuperar'
import SolicitarDemo from './pages/Acceso/SolicitarDemo'
import Placeholder from './views/Placeholder'
import Manual from './views/Manual'
import ContextoCompania from './views/ContextoCompania'
import Usuarios from './views/Usuarios'
import ConfiguracionEmpresa from './views/ConfiguracionEmpresa'
import Empresas from './views/Empresas'
import { avisoSalida } from './utils/salidaSinGuardar'
import BotonAyuda from './components/Ayuda'

const { Content } = Layout

const MOBILE_BREAKPOINT = 768
const APP_NAME = 'Nagare'
const APP_SUBTITLE = 'The Process Consultant'
// Logotipo de la landing (public/brand/LEEME.md), sin marco. El original tiene el texto claro,
// para la barra oscura (temas oscuro e informe ejecutivo); en el tema claro se usa la variante
// con el texto azul marino.
const LOGOS = {
  oscuro: { logotipo: '/brand/nagare-logotipo-horizontal-transparente.svg', simbolo: '/brand/nagare-simbolo.svg' },
  claro: { logotipo: '/brand/nagare-logotipo-horizontal-claro.svg', simbolo: '/brand/nagare-simbolo-claro.svg' }
}
const LOGO_ALTO = 46
const LOGO_ANCHO = Math.round(LOGO_ALTO * 992.3 / 294.5)

const getMenuItems = ({ esAdmin = false, superadmin = false } = {}) => [
  { key: 'home', icon: <HomeOutlined />, label: 'Inicio', path: '/inicio' },
  { type: 'divider' },
  { key: 'analisis-header', type: 'group', label: 'Análisis completo' },
  { key: 'expedientes', icon: <FolderOpenOutlined />, label: 'Mis análisis', path: '/expedientes' },
  { key: 'biblioteca', icon: <BookOutlined />, label: 'Biblioteca de procesos', path: '/biblioteca' },
  { type: 'divider' },
  { key: 'herramientas-header', type: 'group', label: 'Solo una parte del análisis' },
  ...LISTA_HERRAMIENTAS.map(h => ({ key: `h-${h.key}`, icon: h.icon, label: h.corto, path: `/herramientas/${h.key}` })),
  { type: 'divider' },
  { key: 'empresa-header', type: 'group', label: 'Empresa' },
  { key: 'contexto', icon: <BankOutlined />, label: 'Contexto de la compañía', path: '/contexto' },
  ...(esAdmin ? [
    { key: 'usuarios', icon: <TeamOutlined />, label: 'Usuarios', path: '/usuarios' },
    { key: 'configuracion', icon: <ControlOutlined />, label: 'Configuración', path: '/configuracion' }
  ] : []),
  ...(superadmin ? [{ key: 'empresas', icon: <ApartmentOutlined />, label: 'Empresas', path: '/empresas' }] : []),
  { type: 'divider' },
  { key: 'ayuda', icon: <QuestionCircleOutlined />, label: 'Manual de uso', path: '/ayuda' }
]

// Historial de una herramienta: se remonta al cambiar de herramienta
// Enlaces antiguos a la ficha de la biblioteca: ahora los publicados se abren en el editor
function AnalisisBiblioteca() {
  const { id } = useParams()
  return <Navigate to={`/expedientes/${id}`} replace />
}

function HerramientaRoute() {
  const { tipo } = useParams()
  if (!HERRAMIENTAS[tipo]) return <Placeholder title="Herramienta no encontrada" status="—" />
  return <Expedientes key={tipo} tipo={tipo} />
}

function Cargando() {
  return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: 'var(--bg-page)' }}><Spin size="large" /></div>
}

// /entrar con sesión ya abierta: a donde se quería ir (?volver=) o al inicio de la app
function YaDentro() {
  const [params] = useSearchParams()
  return <Navigate to={rutaSegura(params.get('volver'))} replace />
}

// Raíz: decide entre las páginas públicas (landing, entrar, crear cuenta) y la app.
function Raiz() {
  const navigate = useNavigate()
  const location = useLocation()
  // Con Supabase el usuario sale de la sesión; sin Supabase, del email guardado en el navegador
  const [usuario, setUsuarioState] = useState(() => (supabaseActivo ? null : getUsuario()))
  const [comprobandoSesion, setComprobandoSesion] = useState(supabaseActivo)

  useEffect(() => {
    if (!supabaseActivo) return
    const aplicar = (session) => {
      const email = session?.user?.email || ''
      setUsuario(email)
      setUsuarioState(email)
    }
    supabase.auth.getSession().then(({ data }) => {
      aplicar(data?.session)
      setComprobandoSesion(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, session) => aplicar(session))
    return () => sub?.subscription?.unsubscribe()
  }, [])

  const entrar = (u) => { setUsuario(u); setUsuarioState(u) }
  const salir = async () => {
    if (supabaseActivo) await supabase.auth.signOut()
    setUsuario('')
    setUsuarioState('')
    navigate('/', { replace: true })
  }

  const sesion = !!usuario
  const volver = encodeURIComponent(location.pathname + location.search)

  return (
    <Routes>
      {/* La landing se pinta enseguida aunque se esté comprobando la sesión */}
      <Route path="/" element={sesion ? <Navigate to="/inicio" replace /> : <Landing />} />
      <Route path="/entrar" element={comprobandoSesion ? <Cargando /> : sesion ? <YaDentro /> : <Entrar onListo={entrar} />} />
      <Route path="/solicitar-acceso" element={comprobandoSesion ? <Cargando /> : sesion ? <Navigate to="/inicio" replace /> : <CrearCuenta />} />
      <Route path="/crear-cuenta" element={<Navigate to="/solicitar-acceso" replace />} />
      <Route path="/recuperar" element={comprobandoSesion ? <Cargando /> : sesion ? <Navigate to="/inicio" replace /> : <Recuperar />} />
      {/* Sin comprobar la sesión: el enlace del correo abre una de recuperación aquí mismo */}
      <Route path="/nueva-contrasena" element={<NuevaContrasena />} />
      <Route path="/solicitar-demo" element={<SolicitarDemo />} />
      <Route path="/*" element={
        comprobandoSesion ? <Cargando />
          : sesion ? <AppContent usuario={usuario} onSalir={salir} />
            : <Navigate to={`/entrar?volver=${volver}`} replace />
      } />
    </Routes>
  )
}

function AppContent({ usuario, onSalir }) {
  const [collapsed, setCollapsed] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sidebar_collapsed')) || false } catch { return false }
  })
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < MOBILE_BREAKPOINT)
  const [mobileOpen, setMobileOpen] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()
  const { themeMode, setThemeMode } = useTheme()
  const logo = themeMode === 'light' ? LOGOS.claro : LOGOS.oscuro

  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT
      setIsMobile(mobile)
      if (!mobile) setMobileOpen(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const handleSidebarToggle = (value) => {
    setCollapsed(value)
    try { localStorage.setItem('sidebar_collapsed', JSON.stringify(value)) } catch { /* sin persistencia */ }
  }

  // Quién soy: mis empresas y la activa. Las pantallas esperan a saberlo, para que todas
  // trabajen con la misma empresa. Los administradores de la empresa ven además «Usuarios», y los superadministradores «Empresas».
  const [yo, setYo] = useState(null)
  useEffect(() => {
    let vivo = true
    setYo(null)
    api.yo()
      .then(r => {
        if (!vivo) return
        // Si la empresa guardada ya no es suya, el servidor ha elegido otra: se recuerda esa
        if (r.empresa?.id && r.empresa.id !== getEmpresa()) setEmpresa(r.empresa.id)
        // Listas de los formularios, nombre en los informes… antes de pintar nada
        fijarEmpresaActiva(r.config)
        setYo(r)
      })
      .catch(() => vivo && setYo({ error: true, empresas: [] }))
    return () => { vivo = false }
  }, [usuario])
  const esAdmin = !!yo?.esAdmin
  const menuItems = getMenuItems({ esAdmin, superadmin: !!yo?.superadmin })
  const sinEmpresa = yo && !yo.error && yo.gestion && !yo.empresa

  const getSelectedKey = () => {
    if (location.pathname.startsWith('/biblioteca') || location.state?.desde === 'biblioteca') return ['biblioteca']
    if (location.pathname.startsWith('/expedientes')) return ['expedientes']
    const h = location.pathname.match(/^\/herramientas\/([^/]+)/)
    if (h) return [`h-${h[1]}`]
    if (location.pathname.startsWith('/consultas/') && location.state?.tipo) return [`h-${location.state.tipo}`]
    const item = menuItems.find(m => m.path === location.pathname)
    return item ? [item.key] : ['home']
  }

  const { modal } = AntdApp.useApp()
  const handleMenuClick = (e) => {
    const item = menuItems.find(m => m.key === e.key)
    if (!item) return
    const ir = () => {
      navigate(item.path)
      if (isMobile) setMobileOpen(false)
    }
    // Una pantalla con cambios sin guardar (p. ej. el contexto en edición) pide confirmación
    const aviso = item.path !== location.pathname && avisoSalida()
    if (!aviso) return ir()
    modal.confirm({ title: 'Tienes cambios sin guardar', content: aviso, okText: 'Salir sin guardar', okButtonProps: { danger: true }, cancelText: 'Seguir editando', onOk: ir })
  }

  // Menú del pie de la barra lateral: apariencia y usuario (como en TheJTool)
  const temas = [
    { key: 'theme-dark', icon: <MoonOutlined />, label: 'Oscuro' },
    { key: 'theme-light', icon: <SunOutlined />, label: 'Claro' },
    { key: 'theme-executive', icon: <FileTextOutlined />, label: 'Informe ejecutivo' }
  ].map(item => {
    const mode = item.key.replace('theme-', '')
    return {
      ...item,
      label: (
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between', minWidth: 150 }}>
          {item.label}
          {themeMode === mode && <CheckOutlined style={{ color: 'var(--accent-primary-text)' }} />}
        </span>
      ),
      onClick: () => setThemeMode(mode)
    }
  })

  // Cambiar de empresa recarga la app: así no queda nada a la vista de la anterior
  const cambiarEmpresa = (id) => {
    if (id === yo?.empresa?.id) return
    const ir = () => { setEmpresa(id); window.location.assign('/inicio') }
    const aviso = avisoSalida()
    if (!aviso) return ir()
    modal.confirm({ title: 'Tienes cambios sin guardar', content: aviso, okText: 'Cambiar sin guardar', okButtonProps: { danger: true }, cancelText: 'Seguir editando', onOk: ir })
  }
  const empresas = yo?.empresas || []
  const menuEmpresas = empresas.length > 1 ? [{
    key: 'empresa',
    icon: <BankOutlined />,
    label: 'Cambiar de empresa',
    children: empresas.map(e => ({
      key: `empresa-${e.id}`,
      label: (
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'space-between', minWidth: 170 }}>
          {e.nombre}
          {yo?.empresa?.id === e.id && <CheckOutlined style={{ color: 'var(--accent-primary-text)' }} />}
        </span>
      ),
      onClick: () => cambiarEmpresa(e.id)
    }))
  }] : []

  const footerMenuItems = [
    ...menuEmpresas,
    { key: 'theme', icon: <BgColorsOutlined />, label: 'Apariencia', children: temas },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: supabaseActivo ? 'Cerrar sesión' : 'Cambiar de usuario',
      onClick: onSalir
    }
  ]

  const sidebarWidth = isMobile ? 240 : (collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-expanded)')

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg-page)', color: 'var(--text-primary)' }}>

      {isMobile && mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 99, background: 'rgba(0,0,0,0.45)' }}
        />
      )}

      {/* Barra lateral */}
      <div
        style={{
          height: '100vh',
          position: 'fixed',
          left: 0, top: 0, bottom: 0,
          zIndex: 100,
          background: 'var(--bg-sidebar)',
          borderRight: isMobile ? '1px solid var(--sidebar-border)' : 'none',
          transition: isMobile ? 'transform 250ms ease' : 'var(--sidebar-transition)',
          transform: isMobile && !mobileOpen ? 'translateX(-100%)' : 'translateX(0)',
          display: 'flex',
          flexDirection: 'column',
          width: sidebarWidth,
          overflow: 'hidden'
        }}
      >
        <div style={{
          padding: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: (!isMobile && collapsed) ? 'center' : 'space-between',
          minHeight: '48px',
          flexShrink: 0
        }}>
          {(!isMobile && collapsed) ? (
            // Menú contraído: solo el símbolo de las ondas (sin marco); al pulsarlo se despliega
            <button
              type="button"
              onClick={() => handleSidebarToggle(false)}
              aria-label="Desplegar menú"
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex' }}
            >
              <img src={logo.simbolo} alt={APP_NAME} width={30} height={26} style={{ width: 30, height: 26, display: 'block' }} />
            </button>
          ) : (
            <>
              {/* El mismo logotipo que la landing (ondas + «Nagare» + subtítulo, sin marco) */}
              <img
                src={logo.logotipo}
                alt={`${APP_NAME} · ${APP_SUBTITLE}`}
                width={LOGO_ANCHO}
                height={LOGO_ALTO}
                style={{ width: LOGO_ANCHO, height: LOGO_ALTO, display: 'block', flexShrink: 0 }}
              />
              <button
                onClick={() => isMobile ? setMobileOpen(false) : handleSidebarToggle(true)}
                className="sidebar-icon-btn"
                aria-label="Contraer menú"
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: '4px', marginLeft: '8px'
                }}
              >
                <MenuFoldOutlined style={{ fontSize: 16 }} />
              </button>
            </>
          )}
        </div>

        <div style={{ flex: 1, overflow: 'auto', scrollbarWidth: 'thin' }}>
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={getSelectedKey()}
            onClick={handleMenuClick}
            items={menuItems.map(({ path, ...rest }) => rest)}
            style={{ background: 'var(--bg-sidebar)', borderRight: 'none', margin: 0 }}
            inlineCollapsed={!isMobile && collapsed}
          />
        </div>

        {/* Pie: apariencia */}
        <Dropdown menu={{ items: footerMenuItems }} placement="topLeft" trigger={['click']}>
          <div
            className="sidebar-user"
            style={{
              padding: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: (!isMobile && collapsed) ? 'center' : 'flex-start',
              gap: '12px',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <div style={{
              width: '32px', height: '32px', borderRadius: '50%',
              background: 'var(--accent-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontSize: '12px', fontWeight: '600', flexShrink: 0
            }}>
              {usuario.substring(0, 1).toUpperCase()}
            </div>
            {(isMobile || !collapsed) && (
              <div style={{ flex: 1, minWidth: 0, lineHeight: 1.35 }}>
                <div style={{ fontSize: '12px', color: 'var(--sidebar-fg)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {usuario}
                </div>
                {yo?.empresa && (
                  <div style={{ fontSize: '11px', color: 'var(--sidebar-group)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {yo.empresa.nombre}{empresas.length > 1 ? ' · cambiar' : ''}
                  </div>
                )}
              </div>
            )}
          </div>
        </Dropdown>
      </div>

      {/* Contenido */}
      <div style={{
        marginLeft: isMobile ? 0 : (collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-expanded)'),
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        transition: isMobile ? 'none' : 'var(--sidebar-transition)',
        background: 'var(--bg-page)',
        minWidth: 0
      }}>
        {isMobile && (
          <div style={{
            height: 48,
            background: 'var(--bg-sidebar)',
            borderBottom: '1px solid var(--sidebar-border)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 12px',
            gap: 12,
            flexShrink: 0,
            zIndex: 10
          }}>
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menú"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sidebar-fg-active)', display: 'flex', alignItems: 'center', padding: '4px' }}
            >
              <MenuOutlined style={{ fontSize: 20 }} />
            </button>
            <img src={logo.logotipo} alt={`${APP_NAME} · ${APP_SUBTITLE}`} width={Math.round(30 * 992.3 / 294.5)} height={30} style={{ height: 30, width: 'auto', display: 'block' }} />
          </div>
        )}

        <Content className="app-panel" style={{
          padding: isMobile ? '12px' : '20px 28px',
          background: 'var(--bg-canvas)',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          overflow: 'auto'
        }}>
          {!yo ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spin size="large" /></div>
          ) : sinEmpresa ? (
            <Result
              status="info"
              title="Tu cuenta aún no está en ninguna empresa"
              subTitle="Pide al administrador de tu empresa que te dé acceso a Nagare. Cuando lo haga, vuelve a entrar."
              extra={<a className="ant-btn" href={`mailto:${EMAIL_CONTACTO}`}>Escribir a {EMAIL_CONTACTO}</a>}
            />
          ) : (
          <YoContext.Provider value={yo}>
          <Routes>
            <Route path="/inicio" element={<Home />} />
            <Route path="/expedientes" element={<Expedientes key="completo" tipo="completo" />} />
            <Route path="/expedientes/:id" element={<Expediente />} />
            <Route path="/biblioteca" element={<Biblioteca />} />
            <Route path="/biblioteca/:id" element={<AnalisisBiblioteca />} />
            <Route path="/herramientas/:tipo" element={<HerramientaRoute />} />
            <Route path="/consultas/:id" element={<Consulta />} />
            <Route path="/contexto" element={<ContextoCompania />} />
            <Route path="/usuarios" element={<Usuarios />} />
            <Route path="/configuracion" element={<ConfiguracionEmpresa />} />
            <Route path="/administradores" element={<Navigate to="/usuarios" replace />} />
            <Route path="/empresas" element={<Empresas />} />
            <Route path="/ayuda" element={<Manual />} />
            <Route path="*" element={<Placeholder title="Página no encontrada" status="—" />} />
          </Routes>
          </YoContext.Provider>
          )}
        </Content>
        <BotonAyuda />
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Raiz />
    </BrowserRouter>
  )
}
