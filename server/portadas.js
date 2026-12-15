// Portadas de documento (PNG A4) compartidas con el Document Generator de TheJTool.
// Viven en el bucket público «document-uploads» de Supabase Storage, una carpeta por usuario.
// El listado y la URL firmada de subida usan la clave de servicio (solo en el backend).
import express from 'express'
import { supabaseConfigurado, getAdmin } from './supabase.js'

const BUCKET = 'document-uploads'
const router = express.Router()

router.get('/', async (req, res) => {
  if (!supabaseConfigurado()) return res.json({ disponible: false, portadas: [] })
  const storage = getAdmin().storage.from(BUCKET)
  const { data: raiz, error } = await storage.list('', { limit: 1000 })
  if (error) return res.status(502).json({ error: 'storage', detalle: error.message })

  const portadas = []
  // Las carpetas no tienen id ni metadata; los archivos sí
  for (const carpeta of (raiz || []).filter(x => !x.id && !x.metadata)) {
    const { data: archivos, error: e } = await storage.list(carpeta.name, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } })
    if (e) continue
    for (const f of archivos || []) {
      if (!f.name.toLowerCase().endsWith('.png')) continue
      const path = `${carpeta.name}/${f.name}`
      portadas.push({
        nombre: f.name.replace(/^\d+-/, ''),
        path,
        url: storage.getPublicUrl(path).data.publicUrl,
        creada: f.created_at,
        tamano: f.metadata?.size || 0,
        propia: carpeta.name === req.userId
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
  const path = `${req.userId}/${Date.now()}-${nombre.replace(/[^a-zA-Z0-9.-]/g, '_')}`
  const storage = getAdmin().storage.from(BUCKET)
  const { data, error } = await storage.createSignedUploadUrl(path)
  if (error) return res.status(502).json({ error: 'storage', detalle: error.message })
  res.json({ path, token: data.token, url: storage.getPublicUrl(path).data.publicUrl })
})

export default router
