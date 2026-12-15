// Servidor local: API + frontend compilado (dist) si existe.
import { ROOT } from './env.js'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import app from './app.js'
import { isMock, modelId, credencialesOk } from './bedrock.js'
import { modoAuth } from './auth.js'
import { modoAlmacen } from './store.js'

const PORT = Number(process.env.PORT) || 3010

const DIST = path.resolve(ROOT, 'dist')
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST))
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(DIST, 'index.html')))
}

app.listen(PORT, () => {
  console.log(`Analizador de procesos · backend en http://localhost:${PORT}`)
  console.log(`Login: ${modoAuth() === 'supabase' ? 'Supabase (usuarios aprobados de TheJTool)' : 'local (solo email)'} · Análisis guardados en: ${modoAlmacen()}`)
  if (isMock()) console.log('Modo SIMULADO: no se llama a Bedrock')
  else {
    console.log(`Bedrock: ${modelId()} (${process.env.AWS_REGION || 'eu-south-2'})`)
    if (!credencialesOk()) console.warn('AVISO: faltan AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY')
  }
})
