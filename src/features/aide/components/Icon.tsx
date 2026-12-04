// Pictogrammes simples (trait, couleur du texte) pour les entrées de dépannage et les écogestes.
// Les noms viennent du champ `icon` de content/faq.json et content/ecogestes.json.
import type { ReactNode } from 'react'

const PATHS: Record<string, ReactNode> = {
  tap: (
    <>
      <path d="M4 9h9a3 3 0 0 1 3 3v2" />
      <path d="M8 9V6h4v3M6 5h8" />
      <path d="M16 18c0 1.1-.9 2-2 2s-2-.9-2-2c0-1.5 2-4 2-4s2 2.5 2 4Z" />
    </>
  ),
  door: (
    <>
      <path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17" />
      <path d="M3 21h18M14 12h.01" />
    </>
  ),
  bulb: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" />
    </>
  ),
  plug: (
    <>
      <rect x="3" y="9" width="18" height="8" rx="2" />
      <path d="M7 13h.01M11 13h.01M15 13h.01M19 9V6" />
    </>
  ),
  seal: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <path d="M8 7h8v10H8z" />
    </>
  ),
  thermometer: (
    <>
      <path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z" />
      <path d="M12 9v7" />
    </>
  ),
  sand: (
    <>
      <path d="M6 3h12M6 21h12" />
      <path d="M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9" />
    </>
  ),
  heater: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M7 6v12M11 6v12M15 6v12M19 6v12M5 21v-3M19 21v-3" />
    </>
  ),
  boiler: (
    <>
      <rect x="6" y="2" width="12" height="17" rx="5" />
      <path d="M10 22v-3M14 22v-3M12 8v4" />
    </>
  ),
  fridge: (
    <>
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M5 10h14M8 5v2M8 13v3" />
    </>
  ),
  euro: (
    <>
      <path d="M17 6a7 7 0 1 0 0 12" />
      <path d="M4 10h9M4 14h9" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 6" />
    </>
  ),
  home: (
    <>
      <path d="M3 11 12 4l9 7" />
      <path d="M5 10v10h14V10M10 20v-5h4v5" />
    </>
  ),
  leaf: (
    <>
      <path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15" />
      <path d="M5 19 13 11" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" />
    </>
  ),
  go: <path d="m9 6 6 6-6 6" />,
}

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
      {PATHS[name] ?? PATHS.help}
    </svg>
  )
}
