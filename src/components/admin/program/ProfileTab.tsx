import { useEffect, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { HealthConsentGate } from '@/components/admin/program/HealthConsentGate'
import { mergeChanges } from '@/lib/merge-changes'
import { isMinor } from '@/lib/minors'
import { HEALTH_TAGS, SMOKING_OPTIONS } from '@/lib/protocols'

interface ProfileTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
  onSaveClient: (payload: Partial<ClientProfile> & { parentalConsent?: true }) => Promise<ClientProfile>
  onDirtyChange: (dirty: boolean) => void
  onEraseHealthData: () => Promise<void>
}

const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé']
const SEXES = ['Homme', 'Femme']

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
    programDurationWeeks: client.programDurationWeeks != null ? String(client.programDurationWeeks) : '',
  }
}

export function ProfileTab({
  client,
  program,
  onChange,
  onSaveClient,
  onDirtyChange,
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
  const [savingClient, setSavingClient] = useState(false)

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSaveClient() {
    if (client.age !== null && !(Number(form.age) >= 1)) {
      toast.error('L’âge est obligatoire.')
      return
    }
    const becomesMinor = isMinor(Number(form.age)) && !isMinor(client.age)
    if (becomesMinor && !window.confirm('Client mineur : avez-vous l’accord parental signé, sur papier ?')) return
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
      programDurationWeeks: form.programDurationWeeks ? Number(form.programDurationWeeks) : null,
    }
    setSavingClient(true)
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
    } catch {
      toast.error("Échec de l'enregistrement du profil.")
    } finally {
      setSavingClient(false)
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
            <Input value={form.name} onChange={(event) => set('name', event.target.value)} />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(event) => set('email', event.target.value)} />
          </Field>
          <Field label="Téléphone">
            <Input value={form.phone} onChange={(event) => set('phone', event.target.value)} />
          </Field>
          <Field label="Sexe">
            <Select value={form.sex || undefined} onValueChange={(value) => set('sex', value)}>
              <SelectTrigger>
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
            <Input type="number" value={form.age} onChange={(event) => set('age', event.target.value)} />
          </Field>
          {minor ? null : (
            <>
          <Field label="Taille (cm)">
            <Input type="number" disabled={locked} value={form.heightCm} onChange={(event) => set('heightCm', event.target.value)} />
          </Field>
          <Field label="Poids (kg)">
            <Input type="number" disabled={locked} value={form.weightKg} onChange={(event) => set('weightKg', event.target.value)} />
          </Field>
            </>
          )}
          <Field label="Niveau">
            <Select value={form.level || undefined} onValueChange={(value) => set('level', value)}>
              <SelectTrigger>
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
          <Field label="Durée du programme (sem.)">
            <Input
              type="number"
              value={form.programDurationWeeks}
              onChange={(event) => set('programDurationWeeks', event.target.value)}
            />
          </Field>
        </div>
        {locked && !minor ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Taille et poids : saisie possible quand le client aura donné son accord santé dans son espace.
          </p>
        ) : null}
        {minor ? null : (
        <p className="mt-3 text-sm text-muted-foreground">
          Le poids noté ici sert aux calculs. Pour suivre le poids et les mensurations dans le temps, utilisez l’onglet « Progression ».
        </p>
        )}
        <Button className="mt-3" onClick={handleSaveClient} disabled={savingClient}>
          {savingClient ? 'Enregistrement…' : 'Enregistrer le profil'}
        </Button>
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
        <h3 className="mb-3 text-sm font-semibold">Anamnèse santé</h3>
        <HealthConsentGate consent={client.healthConsent}>
        {minor ? null : (
        <>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label className="mb-1 block text-xs">Tabac</Label>
            <Select
              value={program.healthAnamnesis.smoking || undefined}
              onValueChange={(value) => updateHealthAnamnesis({ smoking: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="— Sélectionner —" />
              </SelectTrigger>
              <SelectContent>
                {SMOKING_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Field label="Alcool (verres / semaine)">
            <Input
              type="number"
              value={program.healthAnamnesis.alcohol}
              onChange={(event) => updateHealthAnamnesis({ alcohol: event.target.value })}
            />
          </Field>
        </div>

        <p className="mt-4 mb-2 text-xs font-semibold text-muted-foreground">Antécédents médicaux & chirurgicaux</p>
        <div className="mb-3 flex flex-wrap gap-2">
          {HEALTH_TAGS.map((tag) => {
            const active = program.healthAnamnesis.tags.includes(tag.id)
            return (
              <Badge
                key={tag.id}
                variant={active ? 'default' : 'outline'}
                className="cursor-pointer select-none"
                onClick={() => toggleHealthTag(tag.id)}
              >
                {tag.label}
              </Badge>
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
          <Field label="Médicaments actuels">
            <Input
              placeholder="Ex : bêta-bloquants, Levothyrox…"
              value={program.healthAnamnesis.medications}
              onChange={(event) => updateHealthAnamnesis({ medications: event.target.value })}
            />
          </Field>
          )}
          <Field label="Blessures sportives antérieures">
            <Input
              placeholder="Ex : entorse cheville droite (2022), tendinite épaule…"
              value={program.healthAnamnesis.injuries}
              onChange={(event) => updateHealthAnamnesis({ injuries: event.target.value })}
            />
          </Field>
        </div>
        </HealthConsentGate>
        {client.healthConsent.status !== 'refused' ? (
          <Button variant="destructive" size="sm" className="mt-4" onClick={onEraseHealthData}>
            Effacer les données de santé
          </Button>
        ) : null}
        <p className="mt-3 text-xs text-muted-foreground">
          Pas de suite après le bilan ? Supprimez la fiche entière avec « Supprimer ce client », dans le menu en haut, au plus tard 3 mois après l’appel.
        </p>
      </section>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  )
}
