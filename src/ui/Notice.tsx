import type { ReactNode } from 'react'

/** Encadré : 'alert' pour une consigne de sécurité (rouge), 'info' pour un conseil, 'ok' pour une réussite. */
export function Notice({
  level = 'info',
  title,
  children,
}: {
  level?: 'info' | 'alert' | 'ok'
  title?: ReactNode
  children?: ReactNode
}) {
  const styles = {
    info: 'bg-surface border-ligne text-bleu',
    alert: 'bg-alerte-fond border-alerte/30 text-alerte',
    ok: 'bg-ok-fond border-ok/30 text-ok',
  }[level]
  return (
    <div role={level === 'alert' ? 'alert' : 'note'} className={`rounded-md border p-3 ${styles}`}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className="text-texte">{children}</div>}
    </div>
  )
}
