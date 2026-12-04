import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'ok'

const VARIANTS: Record<Variant, string> = {
  // Action principale : orange foncé, texte blanc (5,1:1)
  primary: 'bg-orange-fonce text-blanc hover:brightness-110',
  // Action secondaire : contour bleu
  secondary: 'bg-blanc text-bleu border-2 border-bleu hover:bg-bleu-clair/40',
  ghost: 'bg-transparent text-bleu underline-offset-4 hover:underline',
  ok: 'bg-ok text-blanc',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  block?: boolean
}

/** Bouton de l'app. Hauteur minimale 48 px (cible tactile). */
export function Button({ variant = 'primary', block, className = '', type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-touch items-center justify-center gap-2 rounded-md px-5 text-lg font-semibold transition disabled:opacity-50 ${VARIANTS[variant]} ${block ? 'w-full' : ''} ${className}`}
      {...rest}
    />
  )
}
