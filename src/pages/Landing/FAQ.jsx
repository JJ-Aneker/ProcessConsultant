import { useEffect } from 'react'
import { FAQ_DATA } from './data/faq'

// Preguntas frecuentes con <details> nativo y su JSON-LD de FAQPage para buscadores.
export default function FAQ() {
  useEffect(() => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.id = 'ng-faq-jsonld'
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ_DATA.map(item => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer }
      }))
    })
    document.head.appendChild(script)
    return () => script.parentNode?.removeChild(script)
  }, [])

  return (
    <section id="faq" className="ng-section ng-faq" aria-labelledby="ng-faq-title">
      <div className="ng-container ng-container-narrow">
        <h2 id="ng-faq-title" className="ng-h2">Preguntas frecuentes</h2>
        <div className="ng-faq-list">
          {FAQ_DATA.map(item => (
            <details key={item.question} className="ng-faq-item">
              <summary>
                <span>{item.question}</span>
                <svg className="ng-faq-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
