import { useState, type FormEvent } from 'react'
import { Button, Card } from '../../../../ui'
import type { Partner, StaffMember, StaffRole } from '../../../../types/domain'
import { AdminShell } from '../components/AdminShell'
import { Messages, SelectField, TextField } from '../components/Field'
import { deleteInvite, inviteStaff, listPartners, listPendingInvites, listStaff, removeStaff } from '../lib/api'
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
            const res = await inviteStaff(v, me.user_id)
            return res.emailSent
              ? `Compte créé. ${v.email} a reçu un lien de connexion par e-mail.`
              : `Compte créé, mais l'e-mail n'est pas parti (${res.emailError}). La personne peut demander un lien depuis la page de connexion /admin.`
          })
        }
      />
      <Messages errors={msg.errors} ok={msg.ok} />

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
}: {
  s: StaffMember
  partner: string
  isMe: boolean
  canRemove: boolean
  onRemove: () => void
}) {
  const [confirm, setConfirm] = useState(false)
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
  onCreate: (v: NonNullable<ReturnType<typeof checkInvite>['value']>) => Promise<void>
}) {
  const roles = creatableRoles(me)
  const blank: InviteForm = { email: '', display_name: '', role: 'partner', partner_id: '' }
  const [form, setForm] = useState<InviteForm>(blank)
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const set = (patch: Partial<InviteForm>) => setForm((f) => ({ ...f, ...patch }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    const res = checkInvite(form, me)
    setErrors(res.errors)
    if (!res.value) return
    setBusy(true)
    await onCreate(res.value)
    setBusy(false)
    setForm(blank)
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
      <p className="text-sm text-gris sm:col-span-2">
        {form.role === 'partner'
          ? 'Un partenaire voit seulement les chiffres agrégés de sa structure, à partir de 5 réponses.'
          : 'Un admin association voit tout, modifie les questionnaires et crée des comptes partenaires.'}{' '}
        La personne reçoit un lien de connexion par e-mail, sans mot de passe.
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
