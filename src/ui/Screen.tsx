import type { ReactNode } from 'react'

/** Gabarit d'un écran mobile : colonne centrée, largeur max 480 px, marges 16 px. */
export function Screen({ header, children, footer }: { header?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-fond">
      {header}
      <main className="flex-1 space-y-4 px-4 py-4">{children}</main>
      {footer}
    </div>
  )
}
