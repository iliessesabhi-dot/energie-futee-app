import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'

const input =
  'w-full min-h-touch rounded-sm border border-ligne bg-blanc px-3 text-base text-texte focus:border-bleu disabled:bg-creme disabled:text-gris'

export function TextField({
  label,
  hint,
  ...rest
}: { label: ReactNode; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block font-semibold text-bleu">
        {label}
      </label>
      <input id={id} className={input} {...rest} />
      {hint && <p className="text-sm text-gris">{hint}</p>}
    </div>
  )
}

export function SelectField({
  label,
  children,
  ...rest
}: { label: ReactNode; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block font-semibold text-bleu">
        {label}
      </label>
      <select id={id} className={input} {...rest}>
        {children}
      </select>
    </div>
  )
}

export function Checkbox({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <label className="flex min-h-touch cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        className="size-5 accent-bleu"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  )
}

/** Liste d'erreurs ou message de réussite sous un formulaire. */
export function Messages({ errors, ok }: { errors?: string[]; ok?: string | null }) {
  if (errors?.length)
    return (
      <div role="alert" className="rounded-md border-s-4 border-alerte bg-alerte-fond p-3 text-alerte">
        <ul className="list-inside list-disc">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </div>
    )
  if (ok)
    return (
      <p role="status" className="rounded-md border-s-4 border-ok bg-ok-fond p-3 text-ok">
        {ok}
      </p>
    )
  return null
}

export function StatusBadge({ status }: { status: 'draft' | 'published' | 'closed' }) {
  const s = {
    draft: ['Brouillon', 'bg-creme text-gris border-ligne'],
    published: ['En ligne', 'bg-ok-fond text-ok border-ok'],
    closed: ['Fermé', 'bg-blanc text-gris border-ligne'],
  }[status]
  return <span className={`rounded-pill border px-2 py-0.5 text-sm font-semibold ${s[1]}`}>{s[0]}</span>
}
