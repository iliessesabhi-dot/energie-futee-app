import type { ReactNode } from 'react'

/**
 * Gabarit d'un écran : colonne de 480 px max, marges 16 px.
 * Sur ordinateur, fond crème autour et colonne bordée : en-tête et onglets restent dans la colonne.
 */
export function Screen({ header, children, footer }: { header?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="min-h-dvh sm:bg-creme">
      <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-fond sm:border-x sm:border-ligne sm:shadow-card">
        {header}
        <main className="flex-1 space-y-4 px-4 py-4">{children}</main>
        {footer}
      </div>
    </div>
  )
}
