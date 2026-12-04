// Pictogrammes de la maquette 1 (traits, couleur héritée du texte).
import type { ReactNode } from 'react'
import type { EquipmentId } from '../../../types/domain'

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

const UI_PATHS = {
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14" />
      <path d="M12 17h.01" />
    </>
  ),
  box: (
    <>
      <path d="M3 8l9-4 9 4v9l-9 4-9-4z" />
      <path d="M3 8l9 4 9-4M12 12v9" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  warn: (
    <>
      <path d="M12 3l10 18H2z" />
      <path d="M12 10v5M12 18h.01" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  next: <path d="M9 5l7 7-7 7" />,
} as const

export type UiIconName = keyof typeof UI_PATHS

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

export function UiIcon({ name, className = 'size-6' }: { name: UiIconName; className?: string }) {
  return <Svg className={className}>{UI_PATHS[name]}</Svg>
}
