// Pictogrammes des 7 équipements (maquette 1) : traits, couleur héritée du texte.
// Partagés par le kit (lot A) et le questionnaire (lot C, réponses en images). Décor : aria-hidden.
import type { ReactNode } from 'react'
import type { EquipmentId } from '../types/domain'

const EQUIPMENT_PATHS: Record<EquipmentId, ReactNode> = {
  ampoule: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
      <path d="M10.5 12.5 12 10l1.5 2.5" />
    </>
  ),
  'coupe-veille': (
    <>
      <rect x="2.5" y="8" width="19" height="8" rx="2.5" />
      <circle cx="7" cy="12" r="1.2" />
      <circle cx="11" cy="12" r="1.2" />
      <circle cx="15" cy="12" r="1.2" />
      <path d="M19 10.5v3" />
    </>
  ),
  robinet: (
    <>
      <path d="M4 9h9a4 4 0 0 1 4 4v1" />
      <path d="M8 9V6M6 6h4" />
      <path d="M15.5 14h3" />
      <path d="M17 17v.5M17 20v.5" />
    </>
  ),
  joint: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1.5" />
      <rect x="7.5" y="6.5" width="9" height="11" rx="1" />
    </>
  ),
  'bas-de-porte': (
    <>
      <path d="M6 20V4h12v16" />
      <circle cx="15" cy="12" r=".8" fill="currentColor" />
      <path d="M4 20h16" />
      <path d="M6 17.5h12" strokeWidth="2.6" />
    </>
  ),
  thermometre: (
    <>
      <path d="M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0z" />
      <path d="M12 9v7" />
    </>
  ),
  sablier: (
    <>
      <path d="M6 3h12M6 21h12" />
      <path d="M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" />
    </>
  ),
}

function Svg({ children, className }: { children: ReactNode; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  )
}

export function EquipmentIcon({ id, className = 'size-6' }: { id: EquipmentId; className?: string }) {
  return <Svg className={className}>{EQUIPMENT_PATHS[id]}</Svg>
}
