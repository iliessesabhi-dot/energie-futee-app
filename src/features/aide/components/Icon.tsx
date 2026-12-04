// Pictogrammes simples (trait, couleur du texte) pour les entrées de dépannage et les écogestes.
// Les noms viennent du champ `icon` de content/faq.json et content/ecogestes.json.
import { ICON_PATHS } from './iconPaths'

/** Pictogramme décoratif (aria-hidden). Nom inconnu : point d'interrogation. */
export function Icon({ name, className = 'size-6' }: { name: string; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {ICON_PATHS[name] ?? ICON_PATHS.help}
    </svg>
  )
}
