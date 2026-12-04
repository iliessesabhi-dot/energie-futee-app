import type { ReactNode } from 'react'

/**
 * Gabarit d'un écran : colonne de 480 px max, marges 16 px.
 * Sur ordinateur, fond crème autour et colonne bordée : en-tête et onglets restent dans la colonne.
 * `wide` : la colonne passe à 960 px à partir de la tablette (md, 768 px) pour une mise en page
 * en 2 colonnes, que l'écran construit lui-même (ex. `md:grid md:grid-cols-2 md:gap-6`).
 */
export function Screen({
  header,
  children,
  footer,
  wide,
}: {
  header?: ReactNode
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  return (
    <div className="min-h-dvh sm:bg-creme">
      <div
        className={`mx-auto flex min-h-dvh max-w-[480px] flex-col bg-fond sm:border-x sm:border-ligne sm:shadow-card ${
          wide ? 'md:max-w-[960px]' : ''
        }`}
      >
        {header}
        <main className={`flex-1 space-y-4 px-4 py-4 ${wide ? 'md:px-6 md:py-6' : ''}`}>{children}</main>
        {footer}
      </div>
    </div>
  )
}
