import { useState } from 'react'
import { Button, Input, Alert } from 'antd'
import { supabase, supabaseActivo } from '../services/supabaseClient'

const traducir = (msg = '') => {
  if (/invalid login credentials/i.test(msg)) return 'Email o contraseña incorrectos.'
  if (/email not confirmed/i.test(msg)) return 'Tu email aún no está confirmado.'
  return msg
}

// Entrada a la aplicación.
// - Con Supabase: email y contraseña de TheJTool; solo usuarios aprobados (igual que TheJTool).
// - Sin Supabase (solo en local): basta con el email.
export default function Identificacion({ onListo }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const ok = email.trim().length >= 3 && (!supabaseActivo || password.length > 0)

  const enviar = async (e) => {
    e.preventDefault()
    if (!ok) return
    const correo = email.trim().toLowerCase()
    if (!supabaseActivo) return onListo(correo)

    setError(null)
    setEnviando(true)
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email: correo, password })
      if (err) throw err
      const { data: aprobado, error: rpcError } = await supabase.rpc('is_user_approved', { user_id: data.user.id })
      if (rpcError) throw new Error('No se pudo comprobar si tu usuario está aprobado.')
      if (!aprobado) {
        await supabase.auth.signOut()
        throw new Error('Tu cuenta aún no está aprobada. Pide acceso al administrador.')
      }
      onListo(data.user.email)
    } catch (err2) {
      setError(traducir(err2.message))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="identificacion">
      <form className="identificacion-card" onSubmit={enviar}>
        <img src="/assets/images/logo.png" alt="" className="identificacion-logo" />
        <h1 className="identificacion-titulo">theJay</h1>
        <p className="identificacion-sub">Analizador de procesos · Canon Iberia</p>

        <label htmlFor="usuario" className="identificacion-label">Email</label>
        <Input id="usuario" size="large" autoFocus autoComplete="username" placeholder="nombre@canon.es"
          value={email} onChange={e => setEmail(e.target.value)} />

        {supabaseActivo ? (
          <>
            <label htmlFor="password" className="identificacion-label" style={{ marginTop: 14 }}>Contraseña</label>
            <Input.Password id="password" size="large" autoComplete="current-password"
              value={password} onChange={e => setPassword(e.target.value)} />
            <p className="identificacion-ayuda">Usa tu cuenta de TheJTool. Tus análisis solo los ves tú.</p>
          </>
        ) : (
          <p className="identificacion-ayuda">Modo local: tus análisis se guardan en este equipo con este email.</p>
        )}

        {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

        <Button type="primary" size="large" htmlType="submit" block disabled={!ok} loading={enviando}>Entrar</Button>
      </form>
    </div>
  )
}
