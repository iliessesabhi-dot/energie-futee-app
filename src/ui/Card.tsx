import type { HTMLAttributes, ReactNode } from 'react'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Numéro affiché dans une pastille orange (charte : cartes numérotées) */
  number?: number
  tone?: 'blanc' | 'creme'
  children: ReactNode
}

export function Card({ number, tone = 'blanc', className = '', children, ...rest }: CardProps) {
  return (
    <div
      className={`relative rounded-lg border border-ligne p-4 shadow-card ${tone === 'creme' ? 'bg-creme' : 'bg-blanc'} ${className}`}
      {...rest}
    >
      {number !== undefined && (
        <span
          aria-hidden
          className="absolute -top-3 start-4 flex size-7 items-center justify-center rounded-pill bg-orange text-sm font-bold text-blanc"
        >
          {number}
        </span>
      )}
      {children}
    </div>
  )
}
