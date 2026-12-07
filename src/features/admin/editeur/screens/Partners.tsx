import { useState, type FormEvent } from 'react'
import { Button, Card } from '../../../../ui'
import type { Lang, Partner, PartnerContact } from '../../../../types/domain'
import { AdminShell } from '../components/AdminShell'
import { Messages, TextField } from '../components/Field'
import { I18nFields } from '../components/I18nFields'
import { QrCard } from '../components/QrCard'
import { createPartner, listPartners, updatePartner, updatePartnerContact } from '../lib/api'
import { checkPartner, checkPartnerContact, slugify, toPartnerContact } from '../lib/rules'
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
              onSaveContact={(c) => run(() => updatePartnerContact(p.id, c), 'Contact enregistré.')}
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
  onSaveContact,
  onToggle,
}: {
  p: Partner & Partial<PartnerContact>
  onRename: (name: string) => Promise<void>
  onSaveContact: (c: PartnerContact) => Promise<void>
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
      <ContactForm p={p} onSave={onSaveContact} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <QrCard title="QR n°1 : sur le kit" url={urls.kit} fileName={`qr-kit-${p.code}`} />
        <QrCard title="QR n°2 : questionnaire à 3 mois" url={urls.survey} fileName={`qr-questionnaire-${p.code}`} />
      </div>
    </Card>
  )
}

/** Contact montré aux familles : téléphone, horaires (traduisibles), lieu. Tout est facultatif. */
function ContactForm({ p, onSave }: { p: Partial<PartnerContact>; onSave: (c: PartnerContact) => Promise<void> }) {
  const [phone, setPhone] = useState(p.contact_phone ?? '')
  const [hours, setHours] = useState<Partial<Record<Lang, string>>>(p.contact_hours ?? {})
  const [place, setPlace] = useState(p.contact_place ?? '')
  const [errors, setErrors] = useState<string[]>([])
  async function submit(e: FormEvent) {
    e.preventDefault()
    const form = { phone, hours, place }
    const errs = checkPartnerContact(form)
    setErrors(errs)
    if (errs.length) return
    await onSave(toPartnerContact(form))
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-md bg-creme p-3">
      <h3 className="text-lg font-bold text-bleu">Contact pour les familles</h3>
      <p className="text-gris">
        Montré aux familles quand un problème n’est pas réglé, sur la fiche thermomètre et sur la page Qui sommes-nous.
        Mettez un numéro où quelqu’un répond.
      </p>
      <TextField
        label="Téléphone"
        type="tel"
        inputMode="tel"
        dir="ltr"
        value={phone}
        placeholder="03 89 00 00 00"
        onChange={(e) => setPhone(e.target.value)}
      />
      <I18nFields label="Horaires" value={hours} onChange={setHours} required={false} />
      <TextField
        label="Lieu"
        value={place}
        maxLength={200}
        placeholder="Accueil du CCAS, 2 rue Exemple"
        onChange={(e) => setPlace(e.target.value)}
      />
      <Messages errors={errors} />
      <Button type="submit" variant="secondary">
        Enregistrer le contact
      </Button>
    </form>
  )
}
