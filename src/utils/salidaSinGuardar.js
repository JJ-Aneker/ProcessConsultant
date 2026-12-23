// Aviso al salir con cambios sin guardar.
// Una pantalla registra una función que devuelve el aviso (o '' si no hay nada pendiente);
// el menú lateral la consulta antes de navegar y el navegador, al cerrar o recargar la pestaña.
let guardia = null

export function registrarGuardia(fn) {
  guardia = fn
  const alCerrar = (e) => { if (fn()) { e.preventDefault(); e.returnValue = '' } }
  window.addEventListener('beforeunload', alCerrar)
  return () => {
    if (guardia === fn) guardia = null
    window.removeEventListener('beforeunload', alCerrar)
  }
}

// Texto del aviso si hay cambios sin guardar; '' si se puede salir
export const avisoSalida = () => (guardia ? guardia() || '' : '')
