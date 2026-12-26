import { createContext, useContext } from 'react'

// Quién soy (GET /api/yo): mis empresas, la activa y si soy administrador o superadministrador.
// Lo carga App.jsx antes de mostrar las pantallas y lo comparte con este contexto.
export const YoContext = createContext(null)

export function useYo() {
  const yo = useContext(YoContext) || {}
  return {
    ...yo,
    esAdmin: !!yo.esAdmin,
    superadmin: !!yo.superadmin,
    empresa: yo.empresa || null,
    empresas: yo.empresas || []
  }
}
