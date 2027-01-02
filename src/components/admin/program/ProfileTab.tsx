import { cloneElement, useEffect, useId, useImperativeHandle, useRef, useState, type ReactElement, type Ref } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { HealthConsentGate, HealthConsentNotice } from '@/components/admin/program/HealthConsentGate'
import { mergeChanges } from '@/lib/merge-changes'
import { isMinor } from '@/lib/minors'
import { HEALTH_TAGS, SMOKING_OPTIONS } from '@/lib/protocols'

interface ProfileTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
  onSaveClient: (payload: Partial<ClientProfile> & { parentalConsent?: true }) => Promise<ClientProfile>
  onDirtyChange: (dirty: boolean) => void
  /** Enregistre le profil depuis le bouton en haut de la fiche. Renvoie faux si rien n'a été enregistré. */
  saveRef: Ref<() => Promise<boolean>>
  onEraseHealthData: () => Promise<void>
}

const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé']
const SEXES = ['Homme', 'Femme']
/** Radix refuse une valeur vide. */
const NOT_NOTED = 'aucun'

function formFromClient(client: ClientProfile) {
  return {
    name: client.name,
    email: client.email ?? '',
    phone: client.phone ?? '',
    sex: client.sex ?? '',
    age: client.age != null ? String(client.age) : '',
    heightCm: client.heightCm != null ? String(client.heightCm) : '',
    weightKg: client.weightKg != null ? String(client.weightKg) : '',
    level: client.level ?? '',
  }
}

export function ProfileTab({
  client,
  program,
  onChange,
  onSaveClient,
  onDirtyChange,
  saveRef,
  onEraseHealthData,
}: ProfileTabProps) {
  const [form, setForm] = useState(() => formFromClient(client))
  const dirty = JSON.stringify(form) !== JSON.stringify(formFromClient(client))

  // Fiche relue (autre écran, brouillon abandonné) : les champs pas touchés ici prennent la nouvelle valeur.
  const shownClient = useRef(client)
  useEffect(() => {
    const before = formFromClient(shownClient.current)
    shownClient.current = client
    setForm((current) => mergeChanges(before, current, formFromClient(client)).merged)
  }, [client])

  // Données de santé effacées : ne pas laisser l'ancien poids et l'ancienne taille à l'écran.
  useEffect(() => {
    if (client.heightCm === null && client.weightKg === null) setForm((prev) => ({ ...prev, heightCm: '', weightKg: '' }))
  }, [client.heightCm, client.weightKg])

  useEffect(() => {
    onDirtyChange(dirty)
  }, [dirty, onDirtyChange])

  const minor = isMinor(client.age)
  const locked = client.healthConsent.status !== 'granted'

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  useImperativeHandle(saveRef, () => handleSaveClient)

  async function handleSaveClient(): Promise<boolean> {
    if (client.age !== null && !(Number(form.age) >= 1)) {
      toast.error('L’âge est obligatoire.')
      return false
    }
    const becomesMinor = isMinor(Number(form.age)) && !isMinor(client.age)
    if (becomesMinor && !window.confirm('Client mineur : avez-vous l’accord parental signé, sur papier ?')) return false
    // N'envoyer que ce qui a changé ici : un autre écran a pu modifier le reste.
    const before = formFromClient(client)
    const changed = (Object.keys(form) as (keyof typeof form)[]).filter((key) => form[key] !== before[key])
    const values: Partial<ClientProfile> = {
      name: form.name,
      email: form.email || null,
      phone: form.phone || null,
      sex: form.sex || null,
      age: form.age ? Number(form.age) : null,
      heightCm: form.heightCm ? Number(form.heightCm) : null,
      weightKg: form.weightKg ? Number(form.weightKg) : null,
      level: form.level || null,
    }
    try {
      const updated = await onSaveClient({
        ...Object.fromEntries(changed.map((key) => [key, values[key]])),
        ...(becomesMinor ? { parentalConsent: true as const } : {}),
      })
      if (changed.includes('email') && client.email && client.status !== 'active') {
        toast.warning('L’ancienne invitation ne marche plus. Utilisez « Renvoyer l’invitation » pour la nouvelle adresse.', { duration: 12_000 })
      }
      // Garder ce qui a été tapé pendant l'enregistrement.
      setForm((current) => (current === form ? formFromClient(updated) : current))
      return true
    } catch {
      toast.error('Le profil n’a pas été enregistré. Votre saisie est toujours là : vérifiez-la, puis réessayez.')
      return false
    }
  }

  function updateObjective(key: keyof ProgramData['objectives'], value: string) {
    onChange({ objectives: { ...program.objectives, [key]: value } })
  }

  function updateHealthAnamnesis(patch: Partial<ProgramData['healthAnamnesis']>) {
    onChange({ healthAnamnesis: { ...program.healthAnamnesis, ...patch } })
  }

  function toggleHealthTag(tagId: string) {
    const tags = program.healthAnamnesis.tags.includes(tagId)
      ? program.healthAnamnesis.tags.filter((tag) => tag !== tagId)
      : [...program.healthAnamnesis.tags, tagId]
    updateHealthAnamnesis({ tags })
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border p-4">
        <h3 className="mb-3 text-sm font-semibold">Informations personnelles</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Nom">
            <Input className="h-11" value={form.name} onChange={(event) => set('name', event.target.value)} />
          </Field>
          <Field label="Email">
            <Input className="h-11" type="email" value={form.email} onChange={(event) => set('email', event.target.value)} />
          </Field>
          <Field label="Téléphone">
            <Input className="h-11" value={form.phone} onChange={(event) => set('phone', event.target.value)} />
          </Field>
          <Field label="Sexe">
            <Select value={form.sex || undefined} onValueChange={(value) => set('sex', value)}>
              <SelectTrigger aria-label="Sexe" className="data-[size=default]:h-11">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {SEXES.map((sex) => (
                  <SelectItem key={sex} value={sex}>
                    {sex}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Âge">
            <Input className="h-11" type="number" value={form.age} onChange={(event) => set('age', event.target.value)} />
          </Field>
          {minor ? null : (
            <>
          <Field label="Taille (cm)">
            <Input className="h-11" type="number" disabled={locked} value={form.heightCm} onChange={(event) => set('heightCm', event.target.value)} />
          </Field>
          <Field label="Poids (kg)">
            <Input className="h-11" type="number" disabled={locked} value={form.weightKg} onChange={(event) => set('weightKg', event.target.value)} />
          </Field>
            </>
          )}
          <Field label="Niveau">
            <Select value={form.level || undefined} onValueChange={(value) => set('level', value)}>
              <SelectTrigger aria-label="Niveau" className="data-[size=default]:h-11">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        {locked && !minor ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Taille et poids : saisie possible quand le client aura donné son accord santé dans son espace.
          </p>
        ) : null}
        {minor ? null : (
        <p className="mt-3 text-sm text-muted-foreground">
          Ensuite, notez son poids dans « Progression » : il se met à jour ici tout seul.
        </p>
        )}
      </section>

      <section className="rounded-lg border p-4">
        <h3 className="mb-3 text-sm font-semibold">Objectifs</h3>
        <p className="mb-3 text-xs text-muted-foreground">
          Rien sur la santé ici, y compris dans « Contraintes » et « Historique sportif » : ces textes ne sont pas effacés si le client retire son accord.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Objectif principal">
            <Textarea value={program.objectives.primary} onChange={(event) => updateObjective('primary', event.target.value)} />
          </Field>
          <Field label="Objectif secondaire">
            <Textarea value={program.objectives.secondary} onChange={(event) => updateObjective('secondary', event.target.value)} />
          </Field>
          <Field label="Contraintes">
            <Textarea
              value={program.objectives.constraints}
              onChange={(event) => updateObjective('constraints', event.target.value)}
            />
          </Field>
          <Field label="Historique sportif">
            <Textarea
              value={program.objectives.healthNotes}
              onChange={(event) => updateObjective('healthNotes', event.target.value)}
            />
          </Field>
          <Field label="Disponibilités">
            <Textarea
              value={program.objectives.otherDetails}
              onChange={(event) => updateObjective('otherDetails', event.target.value)}
            />
          </Field>
          <Field label="Matériel disponible">
            <Textarea
              placeholder="Seulement ce que le client a. Ex. : haltères, élastique"
              value={program.objectives.motivation}
              onChange={(event) => updateObjective('motivation', event.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className="rounded-lg border p-4">
        <h3 className="mb-3 text-sm font-semibold">Santé</h3>
        {locked ? null : <div className="mb-4"><HealthConsentNotice consent={client.healthConsent} /></div>}
        <HealthConsentGate consent={client.healthConsent}>
        {minor ? null : (
        <>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label className="mb-1 block text-xs">Tabac</Label>
            <Select
              value={program.healthAnamnesis.smoking || NOT_NOTED}
              onValueChange={(value) => updateHealthAnamnesis({ smoking: value === NOT_NOTED ? '' : value })}
            >
              <SelectTrigger aria-label="Tabac" className="data-[size=default]:h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOT_NOTED}>Non noté</SelectItem>
                {SMOKING_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Field label="Alcool (verres / semaine)">
            <Input className="h-11"
              type="number"
              value={program.healthAnamnesis.alcohol}
              onChange={(event) => updateHealthAnamnesis({ alcohol: event.target.value })}
            />
          </Field>
        </div>

        <p className="mt-4 mb-2 text-xs font-semibold text-muted-foreground">Problèmes de santé et opérations</p>
        <div className="mb-3 flex flex-wrap gap-2">
          {HEALTH_TAGS.map((tag) => {
            const active = program.healthAnamnesis.tags.includes(tag.id)
            return (
              <Button key={tag.id} variant={active ? 'default' : 'outline'} className="h-11" aria-pressed={active} onClick={() => toggleHealthTag(tag.id)}>
                {tag.label}
              </Button>
            )
          })}
        </div>
        <Textarea
          className="mb-3"
          placeholder="Ex : opération genou droit (2021), hernie discale L4-L5, hypertension traitée…"
          value={program.healthAnamnesis.history}
          onChange={(event) => updateHealthAnamnesis({ history: event.target.value })}
        />
        </>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {minor ? null : (
          <Field label="Médicaments">
            <Input className="h-11"
              placeholder="Ex : bêta-bloquants, Levothyrox…"
              value={program.healthAnamnesis.medications}
              onChange={(event) => updateHealthAnamnesis({ medications: event.target.value })}
            />
          </Field>
          )}
          <Field label="Blessures passées">
            <Input className="h-11"
              placeholder="Ex : entorse cheville droite (2022), tendinite épaule…"
              value={program.healthAnamnesis.injuries}
              onChange={(event) => updateHealthAnamnesis({ injuries: event.target.value })}
            />
          </Field>
        </div>
        </HealthConsentGate>
        {client.healthConsent.status !== 'refused' ? (
          <Button variant="destructive" className="mt-4 h-11" onClick={onEraseHealthData}>
            Effacer les données de santé
          </Button>
        ) : null}
        <p className="mt-3 text-xs text-muted-foreground">
          Pas de suite après le bilan, ou accompagnement terminé ? Ouvrez « … » ou « Autres » en haut, puis « Fin d’accompagnement » : l’effacement se fait ensuite tout seul.
        </p>
      </section>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactElement<{ id?: string }> }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {cloneElement(children, { id })}
    </div>
  )
}
