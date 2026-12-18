import { useEffect } from 'react'
import { Logo, SelectorTema, useNgTheme } from '../Landing/Marca'
import '../../styles/nagare-tokens.css'
import '../../styles/landing.css'

// Marco común de las páginas de acceso: cabecera con logo y tema, y la tarjeta centrada.
export default function MarcoAcceso({ titulo, children }) {
  const [tema, setTema] = useNgTheme()

  useEffect(() => {
    const anterior = document.title
    document.title = `${titulo} · Nagare`
    return () => { document.title = anterior }
  }, [titulo])

  return (
    <div className="ng ng-auth" data-ng-theme={tema}>
      <header className="ng-auth-bar">
        <div className="ng-container ng-auth-top">
          <Logo />
          <SelectorTema tema={tema} setTema={setTema} />
        </div>
      </header>
      <main className="ng-container ng-auth-main">
        <div className="ng-auth-card">{children}</div>
      </main>
    </div>
  )
}
