// Portadas de documento (PNG A4) para exportar a Word.
// Viven en el bucket público «document-uploads» de Supabase Storage: una carpeta por empresa
// y, dentro, una por usuario. Cada empresa ve solo las suyas.
// El listado y la URL firmada de subida usan la clave de servicio (solo en el backend).
import express from 'express'
import { supabaseConfigurado, getAdmin } from './supabase.js'
import { EMPRESA_POR_DEFECTO } from './empresas.js'

const BUCKET = 'document-uploads'
const router = express.Router()

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Las carpetas no tienen id ni metadata; los archivos sí
const carpetasDe = (lista) => (lista || []).filter(x => !x.id && !x.metadata && UUID.test(x.name))

// Portadas de la empresa activa: «<empresa>/<usuario>/archivo.png». Para la empresa por
// defecto también las de antes de las empresas («<usuario>/archivo.png», en la raíz),
// hasta que se muevan con `npm run nagare:empresas -- --mover-portadas`.
router.get('/', async (req, res) => {
  if (!supabaseConfigurado()) return res.json({ disponible: false, portadas: [] })
  const storage = getAdmin().storage.from(BUCKET)
  const { data: propias, error } = await storage.list(req.empresa, { limit: 1000 })
  if (error) return res.status(502).json({ error: 'storage', detalle: error.message })
  const carpetas = carpetasDe(propias).map(c => ({ ruta: `${req.empresa}/${c.name}`, usuario: c.name }))
  if (req.empresa === EMPRESA_POR_DEFECTO) {
    const { data: raiz } = await storage.list('', { limit: 1000 })
    carpetas.push(...carpetasDe(raiz).map(c => ({ ruta: c.name, usuario: c.name })))
  }

  const portadas = []
  for (const carpeta of carpetas) {
    const { data: archivos, error: e } = await storage.list(carpeta.ruta, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } })
    if (e) continue
    for (const f of archivos || []) {
      if (!f.id || !f.name.toLowerCase().endsWith('.png')) continue
      const path = `${carpeta.ruta}/${f.name}`
      portadas.push({
        nombre: f.name.replace(/^\d+-/, ''),
        path,
        url: storage.getPublicUrl(path).data.publicUrl,
        creada: f.created_at,
        tamano: f.metadata?.size || 0,
        propia: carpeta.usuario === req.userId
      })
    }
  }
  portadas.sort((a, b) => new Date(b.creada) - new Date(a.creada))
  res.json({ disponible: true, portadas })
})

// URL firmada para que el navegador suba el PNG directamente a Storage
router.post('/subida', async (req, res) => {
  if (!supabaseConfigurado() || !req.userId) {
    return res.status(400).json({ error: 'config', detalle: 'Subir portadas necesita Supabase.' })
  }
  const nombre = String(req.body?.nombre || '')
  if (!/\.png$/i.test(nombre)) return res.status(400).json({ error: 'formato', detalle: 'La portada tiene que ser un PNG.' })
  const path = `${req.empresa}/${req.userId}/${Date.now()}-${nombre.replace(/[^a-zA-Z0-9.-]/g, '_')}`
  const storage = getAdmin().storage.from(BUCKET)
  const { data, error } = await storage.createSignedUploadUrl(path)
  if (error) return res.status(502).json({ error: 'storage', detalle: error.message })
  res.json({ path, token: data.token, url: storage.getPublicUrl(path).data.publicUrl })
})

export default router
