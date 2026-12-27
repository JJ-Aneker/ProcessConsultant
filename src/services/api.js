import { supabase, supabaseActivo } from './supabaseClient'

// Cliente del backend. El usuario (MVP) se guarda en el navegador y viaja en la cabecera X-Usuario.
const USER_KEY = 'tpc-usuario'

export function getUsuario() {
  try { return localStorage.getItem(USER_KEY) || '' } catch { return '' }
}

export function setUsuario(v) {
  try { localStorage.setItem(USER_KEY, v) } catch { /* sin persistencia */ }
}

// Empresa activa (plan multiempresa). Viaja en la cabecera X-Empresa; el servidor comprueba
// que el usuario pertenece a ella. Vacía: la primera de las suyas.
const EMPRESA_KEY = 'nagare-empresa'

export function getEmpresa() {
  try { return localStorage.getItem(EMPRESA_KEY) || '' } catch { return '' }
}

export function setEmpresa(id) {
  try { id ? localStorage.setItem(EMPRESA_KEY, id) : localStorage.removeItem(EMPRESA_KEY) } catch { /* sin persistencia */ }
}

// Con Supabase: token de la sesión. Sin Supabase (local): email en X-Usuario.
async function cabeceras() {
  const h = { 'Content-Type': 'application/json' }
  const empresa = getEmpresa()
  if (empresa) h['X-Empresa'] = empresa
  if (supabaseActivo) {
    const { data } = await supabase.auth.getSession()
    if (data?.session?.access_token) h.Authorization = `Bearer ${data.session.access_token}`
  } else {
    h['X-Usuario'] = encodeURIComponent(getUsuario())
  }
  return h
}

async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: await cabeceras(),
    body: body ? JSON.stringify(body) : undefined
  })
  return respuesta(res)
}

// Sube un archivo tal cual (sin JSON). Lo usa el asistente para leer documentos.
async function enviarArchivo(url, file) {
  const headers = { ...(await cabeceras()), 'Content-Type': 'application/octet-stream', 'X-Nombre-Archivo': encodeURIComponent(file.name) }
  return respuesta(await fetch(url, { method: 'POST', headers, body: file }))
}

async function respuesta(res) {
  if (res.status === 204) return null
  let data = null
  try { data = await res.json() } catch { /* sin cuerpo */ }
  if (!res.ok) {
    const err = new Error(data?.detalle || data?.error || `Error ${res.status}`)
    err.status = res.status
    err.code = data?.error
    err.data = data
    throw err
  }
  return data
}

export const api = {
  estado: () => request('GET', '/api/estado'),
  // alcance 'empresa': los de toda la empresa (solo administradores)
  listar: (tipo, alcance) => {
    const q = new URLSearchParams()
    if (tipo) q.set('tipo', tipo)
    if (alcance === 'empresa') q.set('alcance', 'empresa')
    return request('GET', `/api/expedientes${q.toString() ? `?${q}` : ''}`)
  },
  crear: (tipo = 'completo') => request('POST', '/api/expedientes', { tipo }),
  crearEjemplo: (clave = 'preparar-oferta', tipo = 'completo') => request('POST', `/api/expedientes/ejemplo/${clave}`, { tipo }),
  leer: (id) => request('GET', `/api/expedientes/${id}`),
  // `base`: versión sobre la que se edita; si alguien guardó después, el servidor responde 409 (conflicto)
  guardar: (id, { datos, resultados, estado, base }) => request('PUT', `/api/expedientes/${id}`, { datos, resultados, estado, base }),
  duplicar: (id) => request('POST', `/api/expedientes/${id}/duplicar`),
  borrar: (id) => request('DELETE', `/api/expedientes/${id}`),
  analizar: (id, paso) => request('POST', `/api/analisis/${id}/paso/${paso}`),
  publicar: (id, publicado) => request('POST', `/api/expedientes/${id}/publicar`, { publicado }),
  biblioteca: () => request('GET', '/api/biblioteca'),
  // Asistente de entrada (fase 2): leer un documento, rellenar la captura y entrevista guiada
  extraerDocumento: (file) => enviarArchivo('/api/asistente/extraer', file),
  rellenarDesdeDocumento: (id, { texto, nombre }) => request('POST', `/api/asistente/${id}/rellenar`, { texto, nombre, ocultarDatos: true }),
  entrevista: (id, { datos, historial }) => request('POST', `/api/asistente/${id}/entrevista`, { datos, historial }),
  // Contexto de la compañía (mejora 8)
  contexto: () => request('GET', '/api/contexto'),
  contextoVersiones: () => request('GET', '/api/contexto/versiones'),
  contextoVersion: (v) => request('GET', `/api/contexto/versiones/${v}`),
  // `versionBase`: versión sobre la que se edita; si otra persona guardó después, 409 (conflicto)
  guardarContexto: ({ secciones, comentario, versionBase }) => request('PUT', '/api/contexto', { secciones, comentario, versionBase }),
  restaurarContexto: (v) => request('POST', `/api/contexto/restaurar/${v}`),
  proponerCambio: ({ seccionId, texto }) => request('POST', '/api/contexto/propuestas', { seccionId, texto }),
  propuestas: () => request('GET', '/api/contexto/propuestas'),
  resolverPropuesta: (id, estado) => request('POST', `/api/contexto/propuestas/${id}`, { estado }),
  // Quién soy: mis empresas, la activa y si soy administrador de ella
  yo: () => request('GET', '/api/yo'),
  // Usuarios de la empresa activa (solo sus administradores)
  miembros: () => request('GET', '/api/miembros'),
  configEmpresa: () => request('GET', '/api/empresa/config'),
  guardarConfigEmpresa: (config) => request('PUT', '/api/empresa/config', { config }),
  // Invita por correo (o añade, si ya tiene cuenta). Devuelve { invitado }
  invitarMiembro: ({ email, nombre, rol }) => request('POST', '/api/miembros', { email, nombre, rol }),
  cambiarRol: (userId, rol) => request('PATCH', `/api/miembros/${userId}`, { rol }),
  quitarMiembro: (userId) => request('DELETE', `/api/miembros/${userId}`),
  // Plataforma (solo superadministradores): empresas y solicitudes de acceso
  empresasPlataforma: () => request('GET', '/api/plataforma/empresas'),
  crearEmpresa: ({ id, nombre, adminEmail, adminNombre }) => request('POST', '/api/plataforma/empresas', { id, nombre, adminEmail, adminNombre }),
  actualizarEmpresa: (id, cambios) => request('PATCH', `/api/plataforma/empresas/${id}`, cambios),
  consumoEmpresa: (id, mes) => request('GET', `/api/plataforma/empresas/${id}/consumo${mes ? `?mes=${mes}` : ''}`),
  crearPerfilEmpresa: (id) => request('POST', `/api/plataforma/empresas/${id}/perfil`),
  quitarPerfilEmpresa: (id) => request('DELETE', `/api/plataforma/empresas/${id}/perfil`),
  anadirAEmpresa: (id, { email, nombre, rol }) => request('POST', `/api/plataforma/empresas/${id}/miembros`, { email, nombre, rol }),
  solicitudes: () => request('GET', '/api/plataforma/solicitudes'),
  asignarSolicitud: (userId, { empresa, rol }) => request('POST', `/api/plataforma/solicitudes/${userId}`, { empresa, rol }),
  rechazarSolicitud: (userId) => request('DELETE', `/api/plataforma/solicitudes/${userId}`),
  portadas: () => request('GET', '/api/portadas'),
  // Sube un PNG de portada a Supabase Storage (carpeta de la empresa activa)
  subirPortada: async (file) => {
    const firma = await request('POST', '/api/portadas/subida', { nombre: file.name })
    const { error } = await supabase.storage.from('document-uploads').uploadToSignedUrl(firma.path, firma.token, file, { contentType: 'image/png' })
    if (error) throw new Error(`No se pudo subir la portada: ${error.message}`)
    return firma
  }
}
