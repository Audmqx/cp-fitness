import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { HealthConsentGate } from '@/components/admin/program/HealthConsentGate'
import {
  HEALTH_TAGS,
  NAP_NEAT,
  NAP_PRO,
  NAP_SPORT,
  SMOKING_OPTIONS,
  calculateBmr,
  energyBlocker,
  energyTargets,
  hydrationLitersPerDay,
  napMultiplier,
} from '@/lib/protocols'

interface ProfileTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
  onSaveClient: (payload: Partial<ClientProfile>) => Promise<ClientProfile>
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

  // Données de santé effacées : ne pas laisser l'ancien poids et l'ancienne taille à l'écran.
  useEffect(() => {
    if (client.heightCm === null && client.weightKg === null) setForm((prev) => ({ ...prev, heightCm: '', weightKg: '' }))
  }, [client.heightCm, client.weightKg])

  useEffect(() => {
    onDirtyChange(dirty)
  }, [dirty, onDirtyChange])

  const locked = client.healthConsent.status !== 'granted'
  const [savingClient, setSavingClient] = useState(false)

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSaveClient() {
    setSavingClient(true)
    try {
      const updated = await onSaveClient({
        name: form.name,
        email: form.email || null,
        phone: form.phone || null,
        sex: form.sex || null,
        age: form.age ? Number(form.age) : null,
        heightCm: form.heightCm ? Number(form.heightCm) : null,
        weightKg: form.weightKg ? Number(form.weightKg) : null,
        level: form.level || null,
        programDurationWeeks: form.programDurationWeeks ? Number(form.programDurationWeeks) : null,
      })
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

  function updateMeasurement(key: keyof ProgramData['measurements'], value: string) {
    onChange({ measurements: { ...program.measurements, [key]: value === '' ? null : Number(value) } })
  }

  function updateMetabolism(key: keyof ProgramData['metabolism'], value: string) {
    onChange({ metabolism: { ...program.metabolism, [key]: value } })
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

  const weightKg = Number(form.weightKg) || 0
  const heightCm = Number(form.heightCm) || 0
  const age = Number(form.age) || 0

  const energyProfile = { weightKg, heightCm, age, sex: form.sex, healthTags: program.healthAnamnesis.tags }
  const blocker = locked ? 'Disponible après l’accord santé du client, car le poids et la taille sont nécessaires.' : energyBlocker(energyProfile)
  const bmr = locked ? null : calculateBmr(energyProfile)
  const napX = useMemo(
    () => napMultiplier(program.metabolism.activityPro, program.metabolism.activitySport, program.metabolism.activityNeat),
    [program.metabolism.activityPro, program.metabolism.activitySport, program.metabolism.activityNeat],
  )
  const targets = energyTargets(bmr, napX)
  const hydration =
    blocker || program.healthAnamnesis.tags.includes('cardio')
      ? null
      : hydrationLitersPerDay(weightKg, program.metabolism.activitySport)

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
          <Field label="Taille (cm)">
            <Input type="number" disabled={locked} value={form.heightCm} onChange={(event) => set('heightCm', event.target.value)} />
          </Field>
          <Field label="Poids (kg)">
            <Input type="number" disabled={locked} value={form.weightKg} onChange={(event) => set('weightKg', event.target.value)} />
          </Field>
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
        {locked ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Taille et poids : saisie possible quand le client aura donné son accord santé dans son espace.
          </p>
        ) : null}
        <Button className="mt-3" onClick={handleSaveClient} disabled={savingClient}>
          {savingClient ? 'Enregistrement…' : 'Enregistrer le profil'}
        </Button>
      </section>

      <section className="rounded-lg border p-4">
        <h3 className="mb-3 text-sm font-semibold">Métabolisme de base — Mifflin-St Jeor</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-muted p-3">
            <p className="text-xs text-muted-foreground">Métabolisme de base (MB)</p>
            <p className="text-2xl font-bold text-primary">{bmr ?? '—'} <span className="text-sm font-normal text-muted-foreground">kcal</span></p>
            <p className="mt-1 text-xs text-muted-foreground">
              {bmr !== null
                ? form.sex === 'Homme'
                  ? `10×${weightKg}+6.25×${heightCm}−5×${age}+5`
                  : `10×${weightKg}+6.25×${heightCm}−5×${age}−161`
                : 'Pas de calcul'}
            </p>
          </div>
          <div className="rounded-lg bg-muted p-3">
            <p className="text-xs text-muted-foreground">DET — Entretien</p>
            <p className="text-2xl font-bold text-emerald-500">{targets?.maintenance ?? '—'} <span className="text-sm font-normal text-muted-foreground">kcal/j</span></p>
            <p className="mt-1 text-xs text-muted-foreground">NAP ×{napX.toFixed(2)} — Pro+Sport+NEAT</p>
          </div>
          <div className="rounded-lg bg-muted p-3">
            <p className="text-xs text-muted-foreground">Repère d’hydratation</p>
            <p className="text-2xl font-bold text-sky-500">{hydration ?? '—'} <span className="text-sm font-normal text-muted-foreground">L/j</span></p>
            <p className="mt-1 text-xs text-muted-foreground">35 ml/kg + bonus sport</p>
          </div>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          {blocker ?? 'Estimations pour un adulte en bonne santé, à ajuster selon ce que vous observez.'}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label className="mb-1 block text-xs">Activité professionnelle</Label>
            <Select value={program.metabolism.activityPro} onValueChange={(value) => updateMetabolism('activityPro', value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NAP_PRO.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.label} — {option.sub}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1 block text-xs">Sport / entraînement</Label>
            <Select value={program.metabolism.activitySport} onValueChange={(value) => updateMetabolism('activitySport', value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NAP_SPORT.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1 block text-xs">NEAT — Activité hors sport</Label>
            <Select value={program.metabolism.activityNeat} onValueChange={(value) => updateMetabolism('activityNeat', value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NAP_NEAT.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.label} — {option.sub}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {targets ? (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-sky-500/40 bg-sky-500/5 p-3">
            <p className="text-xs text-sky-500">Déficit{targets.deficitLimited ? '' : ' −500 kcal'}</p>
            <p className="text-xl font-bold text-sky-500">{targets.deficit} <span className="text-sm font-normal text-muted-foreground">kcal/j</span></p>
            <p className="mt-1 text-xs text-muted-foreground">{targets.deficitLimited ? 'Limité au métabolisme de base' : 'Le résultat varie selon la personne'}</p>
          </div>
          <div className="rounded-lg border border-purple-500/40 bg-purple-500/5 p-3">
            <p className="text-xs text-purple-500">Surplus +300 kcal</p>
            <p className="text-xl font-bold text-purple-500">{targets.surplus} <span className="text-sm font-normal text-muted-foreground">kcal/j</span></p>
            <p className="mt-1 text-xs text-muted-foreground">Prise de masse progressive</p>
          </div>
        </div>
        ) : null}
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
              value={program.objectives.motivation}
              onChange={(event) => updateObjective('motivation', event.target.value)}
            />
          </Field>
        </div>
      </section>

      <section className="rounded-lg border p-4">
        <h3 className="mb-3 text-sm font-semibold">Anamnèse santé</h3>
        <HealthConsentGate consent={client.healthConsent}>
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Médicaments actuels">
            <Input
              placeholder="Ex : bêta-bloquants, Levothyrox…"
              value={program.healthAnamnesis.medications}
              onChange={(event) => updateHealthAnamnesis({ medications: event.target.value })}
            />
          </Field>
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
          Pas de suite après le bilan ? Supprimez la fiche entière avec « Supprimer », en haut, au plus tard 3 mois après l’appel.
        </p>
      </section>

      <section className="rounded-lg border p-4">
        <h3 className="mb-3 text-sm font-semibold">Mensurations</h3>
        <HealthConsentGate consent={client.healthConsent}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Tour de taille (cm)">
            <Input
              type="number"
              value={program.measurements.waist ?? ''}
              onChange={(event) => updateMeasurement('waist', event.target.value)}
            />
          </Field>
          <Field label="Tour de hanches (cm)">
            <Input
              type="number"
              value={program.measurements.hips ?? ''}
              onChange={(event) => updateMeasurement('hips', event.target.value)}
            />
          </Field>
          <Field label="Masse grasse (%)">
            <Input
              type="number"
              value={program.measurements.bodyFat ?? ''}
              onChange={(event) => updateMeasurement('bodyFat', event.target.value)}
            />
          </Field>
        </div>
        </HealthConsentGate>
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
