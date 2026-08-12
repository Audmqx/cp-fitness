import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ClientProfile, ProgramData } from '@/api/coachApi'

interface ProfileTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
  onSaveClient: (payload: Partial<ClientProfile>) => Promise<void>
}

const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé']
const SEXES = ['Homme', 'Femme']

export function ProfileTab({ client, program, onChange, onSaveClient }: ProfileTabProps) {
  const [form, setForm] = useState({
    name: client.name,
    email: client.email ?? '',
    phone: client.phone ?? '',
    sex: client.sex ?? '',
    age: client.age != null ? String(client.age) : '',
    heightCm: client.heightCm != null ? String(client.heightCm) : '',
    weightKg: client.weightKg != null ? String(client.weightKg) : '',
    level: client.level ?? '',
    programDurationWeeks: client.programDurationWeeks != null ? String(client.programDurationWeeks) : '',
  })
  const [savingClient, setSavingClient] = useState(false)

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSaveClient() {
    setSavingClient(true)
    try {
      await onSaveClient({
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
            <Input type="number" value={form.heightCm} onChange={(event) => set('heightCm', event.target.value)} />
          </Field>
          <Field label="Poids (kg)">
            <Input type="number" value={form.weightKg} onChange={(event) => set('weightKg', event.target.value)} />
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
        <Button className="mt-4" onClick={handleSaveClient} disabled={savingClient}>
          {savingClient ? 'Enregistrement…' : 'Enregistrer le profil'}
        </Button>
      </section>

      <section className="rounded-lg border p-4">
        <h3 className="mb-3 text-sm font-semibold">Objectifs</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Objectif principal">
            <Textarea value={program.objectives.primary} onChange={(event) => updateObjective('primary', event.target.value)} />
          </Field>
          <Field label="Objectif secondaire">
            <Textarea
              value={program.objectives.secondary}
              onChange={(event) => updateObjective('secondary', event.target.value)}
            />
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
        <h3 className="mb-3 text-sm font-semibold">Mensurations</h3>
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
