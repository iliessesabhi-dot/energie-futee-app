import type { HTMLAttributes, ReactNode } from 'react'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Numéro affiché dans une pastille bleue (charte : cartes numérotées) */
  number?: number
  tone?: 'blanc' | 'creme'
  children: ReactNode
}

/**
 * Carte : un seul niveau de cadre (revue design du 4 déc.).
 * Blanche = bordure fine sans ombre ; crème = aplat sans bordure.
 * Ne pas imbriquer une Card dans une Card : à l'intérieur, séparer par des lignes (`divide-y divide-ligne`).
 */
export function Card({ number, tone = 'blanc', className = '', children, ...rest }: CardProps) {
  return (
    <div
      className={`relative rounded-lg p-4 ${tone === 'creme' ? 'bg-surface' : 'border border-ligne bg-blanc'} ${className}`}
      {...rest}
    >
      {number !== undefined && (
        <span
          aria-hidden
          className="absolute -top-3 start-4 flex size-7 items-center justify-center rounded-pill bg-bleu text-sm font-semibold text-blanc"
        >
          {number}
        </span>
      )}
      {children}
    </div>
  )
}
