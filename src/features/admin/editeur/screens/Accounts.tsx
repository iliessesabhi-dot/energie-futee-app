import { useState, type FormEvent } from 'react'
import { Button, Card } from '../../../../ui'
import type { Partner, StaffMember, StaffRole } from '../../../../types/domain'
import { AdminShell } from '../components/AdminShell'
import { Messages, SelectField, TextField } from '../components/Field'
import { checkPassword, generatePassword } from '../../auth/password'
import {
  createStaffAccount,
  deleteInvite,
  listPartners,
  listPendingInvites,
  listStaff,
  removeStaff,
  resetStaffPassword,
} from '../lib/api'
import { canRemoveAccess, checkInvite, creatableRoles, type InviteForm } from '../lib/rules'
import { useLoad } from '../lib/useLoad'

const ROLE_LABELS: Record<StaffRole, string> = {
  association: 'Admin association',
  partner: 'Partenaire (lecture seule)',
}

/**
 * Écran « Créer un compte » et liste des accès au back-office.
 * Un admin association crée des comptes partenaires ; seul le super-admin crée des admins association.
 */
export function Accounts({ me }: { me: StaffMember }) {
  const { data, error, reload } = useLoad(() => Promise.all([listStaff(), listPendingInvites(), listPartners()]))
  const [msg, setMsg] = useState<{ errors: string[]; ok?: string }>({ errors: [] })
  const [credentials, setCredentials] = useState<{ email: string; password: string } | null>(null)
  const [staff, invites, partners] = data ?? [[], [], []]
  const partnerName = (id: string | null) => partners.find((p) => p.id === id)?.name ?? ''

  async function run(action: () => Promise<string>) {
    try {
      const ok = await action()
      setMsg({ errors: [], ok })
      reload()
    } catch (err) {
      setMsg({ errors: [(err as Error).message] })
    }
  }

  return (
    <AdminShell title="Comptes du back-office">
      {error && <Messages errors={[error]} />}
      <CreateAccount
        me={me}
        partners={partners}
        onCreate={(v) =>
          run(async () => {
            await createStaffAccount(v)
            setCredentials({ email: v.email, password: v.password })
            return `Compte créé pour ${v.email}.`
          })
        }
      />
      <Messages errors={msg.errors} ok={msg.ok} />
      {credentials && <Credentials {...credentials} onClose={() => setCredentials(null)} />}

      {invites.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-bleu">En attente de première connexion</h2>
          <ul className="space-y-2">
            {invites.map((i) => (
              <li key={i.email}>
                <Card className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold break-all">
                      {i.display_name ? `${i.display_name} · ${i.email}` : i.email}
                    </p>
                    <p className="text-sm text-gris">
                      {ROLE_LABELS[i.role]}
                      {i.partner_id && ` · ${partnerName(i.partner_id)}`}
                    </p>
                  </div>
                  {creatableRoles(me).includes(i.role) && !i.is_superadmin && (
                    <Button
                      variant="ghost"
                      onClick={() => run(async () => (await deleteInvite(i.email), 'Invitation annulée.'))}
                    >
                      Annuler
                    </Button>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-bleu">Comptes actifs</h2>
        <ul className="space-y-2">
          {staff.map((s) => (
            <li key={s.user_id}>
              <StaffRow
                s={s}
                partner={partnerName(s.partner_id)}
                isMe={s.user_id === me.user_id}
                canRemove={canRemoveAccess(me, s)}
                onRemove={() => run(async () => (await removeStaff(s), `Accès retiré pour ${s.email}.`))}
                onReset={() =>
                  run(async () => {
                    const password = generatePassword()
                    await resetStaffPassword(s.user_id, password)
                    setCredentials({ email: s.email, password })
                    return `Nouveau mot de passe provisoire pour ${s.email}.`
                  })
                }
              />
            </li>
          ))}
        </ul>
      </section>
    </AdminShell>
  )
}

function StaffRow({
  s,
  partner,
  isMe,
  canRemove,
  onRemove,
  onReset,
}: {
  s: StaffMember
  partner: string
  isMe: boolean
  canRemove: boolean
  onRemove: () => void
  onReset: () => void
}) {
  const [confirm, setConfirm] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  return (
    <Card className="flex flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-all">
          {s.display_name ? `${s.display_name} · ${s.email}` : s.email}
          {isMe && ' (vous)'}
        </p>
        <p className="text-sm text-gris">
          {s.is_superadmin ? 'Super-admin' : ROLE_LABELS[s.role]}
          {partner && ` · ${partner}`}
        </p>
      </div>
      {canRemove &&
        (confirmReset ? (
          <span className="flex flex-wrap items-center gap-2">
            <span>Créer un nouveau mot de passe provisoire ?</span>
            <Button
              onClick={() => {
                setConfirmReset(false)
                onReset()
              }}
            >
              Oui, réinitialiser
            </Button>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>
              Non
            </Button>
          </span>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmReset(true)}>
            Mot de passe oublié
          </Button>
        ))}
      {canRemove &&
        (confirm ? (
          <span className="flex flex-wrap items-center gap-2">
            <span>Retirer l’accès ?</span>
            <Button onClick={onRemove}>Oui, retirer</Button>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Non
            </Button>
          </span>
        ) : (
          <Button variant="ghost" onClick={() => setConfirm(true)}>
            Retirer l’accès
          </Button>
        ))}
    </Card>
  )
}

function CreateAccount({
  me,
  partners,
  onCreate,
}: {
  me: StaffMember
  partners: Partner[]
  onCreate: (v: NonNullable<ReturnType<typeof checkInvite>['value']> & { password: string }) => Promise<void>
}) {
  const roles = creatableRoles(me)
  const blank: InviteForm = { email: '', display_name: '', role: 'partner', partner_id: '' }
  const [form, setForm] = useState<InviteForm>(blank)
  const [password, setPassword] = useState(generatePassword)
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const set = (patch: Partial<InviteForm>) => setForm((f) => ({ ...f, ...patch }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    const res = checkInvite(form, me)
    const errs = [...res.errors, ...checkPassword(password)]
    setErrors(errs)
    if (!res.value || errs.length) return
    setBusy(true)
    await onCreate({ ...res.value, password })
    setBusy(false)
    setForm(blank)
    setPassword(generatePassword())
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-lg bg-creme p-4 sm:grid-cols-2">
      <h2 className="text-lg font-bold text-bleu sm:col-span-2">Créer un compte</h2>
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="font-semibold text-bleu">Profil</legend>
        <div className="flex flex-wrap gap-2">
          {(['association', 'partner'] as const).map((r) => (
            <label
              key={r}
              className={`flex min-h-touch items-center gap-2 rounded-md border-2 px-3 ${
                form.role === r ? 'border-bleu bg-blanc' : 'border-ligne'
              } ${roles.includes(r) ? 'cursor-pointer' : 'opacity-50'}`}
            >
              <input
                type="radio"
                name="role"
                className="accent-bleu"
                value={r}
                checked={form.role === r}
                disabled={!roles.includes(r)}
                onChange={() => set({ role: r })}
              />
              {ROLE_LABELS[r]}
            </label>
          ))}
        </div>
        {!roles.includes('association') && (
          <p className="text-sm text-gris">Seul le super-admin crée des comptes admin association.</p>
        )}
      </fieldset>
      <TextField
        label="Adresse e-mail"
        type="email"
        autoComplete="off"
        value={form.email}
        onChange={(e) => set({ email: e.target.value })}
      />
      <TextField
        label="Nom affiché (facultatif)"
        value={form.display_name}
        maxLength={80}
        onChange={(e) => set({ display_name: e.target.value })}
      />
      {form.role === 'partner' && (
        <SelectField label="Structure" value={form.partner_id} onChange={(e) => set({ partner_id: e.target.value })}>
          <option value="">Choisir…</option>
          {partners
            .filter((p) => p.active)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </SelectField>
      )}
      <div className="flex items-end gap-2 sm:col-span-2">
        <div className="flex-1">
          <TextField
            label="Mot de passe provisoire"
            autoComplete="off"
            spellCheck={false}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="10 caractères minimum. Vous le transmettez vous-même à la personne."
          />
        </div>
        <Button type="button" variant="ghost" onClick={() => setPassword(generatePassword())}>
          Générer un autre
        </Button>
      </div>
      <p className="text-sm text-gris sm:col-span-2">
        {form.role === 'partner'
          ? 'Un partenaire voit seulement les chiffres agrégés de sa structure, à partir de 5 réponses.'
          : 'Un admin association voit tout, modifie les questionnaires et crée des comptes partenaires.'}{' '}
        Aucun e-mail n’est envoyé : à sa première connexion, la personne choisit son propre mot de passe.
      </p>
      <div className="sm:col-span-2">
        <Messages errors={errors} />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={busy || roles.length === 0}>
          Créer le compte
        </Button>
      </div>
    </form>
  )
}

/** Identifiants à transmettre : affichés une seule fois, le mot de passe n'est pas conservé. */
function Credentials({ email, password, onClose }: { email: string; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const text = `Back-office Énergie Futée\nAdresse : ${window.location.origin}/admin\nIdentifiant : ${email}\nMot de passe provisoire : ${password}\nÀ la première connexion, vous choisirez votre propre mot de passe.`
  return (
    <section className="space-y-3 rounded-lg border-2 border-bleu bg-blanc p-4" aria-label="Identifiants à transmettre">
      <h2 className="text-lg font-bold text-bleu">Identifiants à transmettre</h2>
      <p className="text-sm text-gris">Notez-les maintenant : le mot de passe ne sera plus affiché.</p>
      <pre className="overflow-x-auto rounded-md bg-creme p-3 text-base whitespace-pre-wrap break-all">{text}</pre>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            void navigator.clipboard?.writeText(text).then(() => setCopied(true))
          }}
        >
          {copied ? 'Copié' : 'Copier'}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          J’ai transmis les identifiants
        </Button>
      </div>
    </section>
  )
}
