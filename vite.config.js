import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import dotenv from 'dotenv'

// Puertos propios: 5173 = TheJTool, 5174 = Mebuki.
// strictPort: si el puerto está ocupado, falla en vez de saltar a otro.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // En local, ENV_DESDE (p. ej. ../TheJTool/.env) también aporta la URL y la clave pública de Supabase
  const define = {}

  // SUPABASE_PROYECTO=nagare: el proyecto Supabase propio de Nagare (ver server/env.js)
  if (env.SUPABASE_PROYECTO === 'nagare') {
    for (const [k, origen] of [['VITE_SUPABASE_URL', 'NAGARE_SUPABASE_URL'], ['VITE_SUPABASE_ANON_KEY', 'NAGARE_SUPABASE_ANON_KEY']]) {
      if (env[origen]) { define[`import.meta.env.${k}`] = JSON.stringify(env[origen]); env[k] = env[origen] }
    }
  }

  const desde = env.ENV_DESDE || env.AWS_ENV_DESDE
  if (desde) {
    try {
      const vars = dotenv.parse(fs.readFileSync(path.resolve(process.cwd(), desde)))
      for (const k of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']) {
        if (!env[k] && vars[k]) define[`import.meta.env.${k}`] = JSON.stringify(vars[k])
      }
    } catch {
      // sin archivo: se sigue sin Supabase (modo local)
    }
  }

  return {
    plugins: [react()],
    define,
    server: {
      port: 5180,
      strictPort: true,
      host: true,
      open: true,
      proxy: {
        '/api': {
          target: 'http://localhost:3010',
          changeOrigin: true
        }
      }
    },
    build: {
      outDir: 'dist',
      sourcemap: true
    }
  }
})
