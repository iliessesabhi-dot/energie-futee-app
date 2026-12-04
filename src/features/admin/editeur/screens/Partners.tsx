import { useState, type FormEvent } from 'react'
import { Button, Card } from '../../../../ui'
import type { Partner } from '../../../../types/domain'
import { AdminShell } from '../components/AdminShell'
import { Messages, TextField } from '../components/Field'
import { QrCard } from '../components/QrCard'
import { createPartner, listPartners, updatePartner } from '../lib/api'
import { checkPartner, slugify } from '../lib/rules'
import { useLoad } from '../lib/useLoad'
import { qrUrls } from '../qr/qr'

export function Partners() {
  const { data, error, reload } = useLoad(listPartners)
  const [msg, setMsg] = useState<{ errors: string[]; ok?: string }>({ errors: [] })

  async function run(action: () => Promise<void>, ok: string) {
    try {
      await action()
      setMsg({ errors: [], ok })
      reload()
    } catch (err) {
      setMsg({ errors: [(err as Error).message] })
    }
  }

  return (
    <AdminShell title="Partenaires et QR codes">
      <p>
        Chaque structure a deux QR codes : le <strong>QR n°1</strong> se colle sur le kit, le <strong>QR n°2</strong>{' '}
        ouvre le questionnaire à 3 mois. Les réponses sont rattachées à la structure.
      </p>
      {error && <Messages errors={[error]} />}
      <Messages errors={msg.errors} ok={msg.ok} />
      <NewPartner onCreate={(name, code) => run(() => createPartner(name, code), `Structure « ${name} » ajoutée.`)} />
      {!data && !error && <p>Chargement…</p>}
      <ul className="space-y-4">
        {data?.map((p) => (
          <li key={p.id}>
            <PartnerCard
              p={p}
              onRename={(name) => run(() => updatePartner(p.id, { name }), 'Nom enregistré.')}
              onToggle={() =>
                run(
                  () => updatePartner(p.id, { active: !p.active }),
                  p.active ? 'Structure désactivée : ses QR codes ne la rattachent plus.' : 'Structure réactivée.',
                )
              }
            />
          </li>
        ))}
      </ul>
    </AdminShell>
  )
}

function NewPartner({ onCreate }: { onCreate: (name: string, code: string) => Promise<void> }) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [codeTouched, setCodeTouched] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs = checkPartner(name, code)
    setErrors(errs)
    if (errs.length) return
    await onCreate(name.trim(), code)
    setName('')
    setCode('')
    setCodeTouched(false)
  }
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-lg bg-creme p-4 sm:grid-cols-2">
      <h2 className="text-lg font-bold text-bleu sm:col-span-2">Nouvelle structure</h2>
      <TextField
        label="Nom"
        value={name}
        placeholder="CCAS de Colmar"
        onChange={(e) => {
          setName(e.target.value)
          if (!codeTouched) setCode(slugify(e.target.value.replace(/^ccas (de |d')?/i, '')))
        }}
      />
      <TextField
        label="Code dans les QR"
        value={code}
        hint="Ne change plus une fois les QR imprimés."
        onChange={(e) => {
          setCodeTouched(true)
          setCode(e.target.value.toLowerCase())
        }}
      />
      <div className="sm:col-span-2">
        <Messages errors={errors} />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit">Ajouter la structure</Button>
      </div>
    </form>
  )
}

function PartnerCard({
  p,
  onRename,
  onToggle,
}: {
  p: Partner
  onRename: (name: string) => Promise<void>
  onToggle: () => Promise<void>
}) {
  const [name, setName] = useState(p.name)
  const urls = qrUrls(window.location.origin, p.code)
  return (
    <Card className={p.active ? '' : 'opacity-70'}>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1">
          <TextField label={`Nom (code : ${p.code})`} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <Button variant="secondary" disabled={!name.trim() || name === p.name} onClick={() => onRename(name.trim())}>
          Renommer
        </Button>
        <Button variant="ghost" onClick={onToggle}>
          {p.active ? 'Désactiver' : 'Réactiver'}
        </Button>
      </div>
      {!p.active && <p className="mt-2 font-semibold text-alerte">Désactivée</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <QrCard title="QR n°1 : sur le kit" url={urls.kit} fileName={`qr-kit-${p.code}`} />
        <QrCard title="QR n°2 : questionnaire à 3 mois" url={urls.survey} fileName={`qr-questionnaire-${p.code}`} />
      </div>
    </Card>
  )
}
