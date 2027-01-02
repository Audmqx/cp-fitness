import { X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { withProtocolTests } from '@/lib/measures'
import { isMinor } from '@/lib/minors'
import { HealthConsentGate } from '@/components/admin/program/HealthConsentGate'
import { PROTOCOL_LEVELS, POSTURE_BACK_OPTIONS, POSTURE_FRONT_OPTIONS, POSTURE_PROFILE_OPTIONS, withProtocolMobility, type MobilityRow, type MuscleRow } from '@/lib/protocols'

type Posture = ProgramData['postureProtocol']
type PainPoint = ProgramData['painPoints'][number]
type Side = MobilityRow['side']

interface BilanTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
  onOpen: (tab: string) => void
}

/** Radix refuse une valeur vide. */
const NONE = 'aucun'
const SIDES: { value: Side; label: string }[] = [
  { value: 'Bi', label: 'Les deux côtés' },
  { value: 'Droit', label: 'Côté droit' },
  { value: 'Gauche', label: 'Côté gauche' },
]
const MUSCLE_LEVELS: Exclude<MuscleRow['level'], ''>[] = ['Léger', 'Modéré', 'Important']
const PAIN_FIELDS: { key: keyof PainPoint; label: string; placeholder: string }[] = [
  { key: 'zone', label: 'Où', placeholder: 'Ex. : épaule droite' },
  { key: 'type', label: 'Type', placeholder: 'Ex. : gêne, pincement' },
  { key: 'intensity', label: 'Intensité', placeholder: 'Ex. : 3 sur 10' },
  { key: 'trigger', label: 'Quand', placeholder: 'Ex. : bras au-dessus de la tête' },
]
const VIEWS: { key: 'frontView' | 'sideView' | 'backView'; label: string; options: string[] }[] = [
  { key: 'frontView', label: 'De face', options: POSTURE_FRONT_OPTIONS },
  { key: 'sideView', label: 'De profil', options: POSTURE_PROFILE_OPTIONS },
  { key: 'backView', label: 'De dos', options: POSTURE_BACK_OPTIONS },
]

const replaceAt = <T,>(list: T[], index: number, patch: Partial<T>) => list.map((item, i) => (i === index ? { ...item, ...patch } : item))

export function BilanTab({ client, program, onChange, onOpen }: BilanTabProps) {
  // Pour un mineur, seules les douleurs se notent ici.
  const minor = isMinor(client.age)
  const posture = program.postureProtocol

  function update(patch: Partial<Posture>) {
    onChange({ postureProtocol: { ...posture, ...patch } })
  }

  function addProtocol(level: number) {
    const measureLog = withProtocolTests(program.measureLog, level)
    const mobility = withProtocolMobility(posture.mobility, level)
    const count = mobility.length - posture.mobility.length + measureLog.metrics.length - program.measureLog.metrics.length
    if (count === 0) {
      toast.info('Tous les tests de ce bilan sont déjà là.')
      return
    }
    onChange({ postureProtocol: { ...posture, mobility }, measureLog })
    toast.success('Tests ajoutés. Les tests chiffrés (gainage, équilibre…) se notent dans « Progression ».', {
      action: { label: 'Ouvrir', onClick: () => onOpen('progress') },
    })
  }

  return (
    <HealthConsentGate consent={client.healthConsent}>
      <div className="flex flex-col gap-8">
        <PainPoints points={program.painPoints} onChange={(painPoints) => onChange({ painPoints })} />
        {minor ? null : (
          <>
            <section className="flex flex-col gap-3">
              <h3 className="font-semibold">Mobilité</h3>
              <p className="text-sm text-muted-foreground">
                Ajoutez les tests d’un coup, puis notez seulement ce que vous voyez. Rien de déjà noté n’est remplacé. Pas de test sur une zone douloureuse.
              </p>
              <div className="flex flex-wrap gap-2">
                {PROTOCOL_LEVELS.map((protocol) => (
                  <Button key={protocol.key} variant="outline" className="h-11" onClick={() => addProtocol(protocol.level)}>
                    + Bilan {protocol.label.toLowerCase()}
                  </Button>
                ))}
              </div>
              <MobilityTests rows={posture.mobility} onChange={(mobility) => update({ mobility })} />
            </section>

            <section className="flex flex-col gap-3">
              <h3 className="font-semibold">Posture</h3>
              <p className="text-sm text-muted-foreground">Ce que vous observez, pas un diagnostic.</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {VIEWS.map(({ key, label, options }) => (
                  <div key={key} className="flex flex-col gap-1.5">
                    <Label>{label}</Label>
                    <Select value={posture[key] || NONE} onValueChange={(value) => update({ [key]: value === NONE ? '' : value })}>
                      <SelectTrigger aria-label={label} className="w-full data-[size=default]:h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Non noté</SelectItem>
                        {/* Une ancienne observation, notée avec d'autres mots, reste affichée. */}
                        {(posture[key] && !options.includes(posture[key]) ? [posture[key], ...options] : options).map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="bilan-observation">Observation libre</Label>
                <Textarea id="bilan-observation" value={posture.observation} onChange={(event) => update({ observation: event.target.value })} />
              </div>
              <StiffMuscles rows={posture.muscle} onChange={(muscle) => update({ muscle })} />
            </section>

            <section className="flex flex-col gap-1.5">
              <Label htmlFor="bilan-attention" className="text-base font-semibold">
                À retenir pour ses séances
              </Label>
              <p className="text-sm text-muted-foreground">Rappelé dans l’aperçu et pendant que vous préparez ses séances.</p>
              <Textarea id="bilan-attention" value={posture.attentionNotes} onChange={(event) => update({ attentionNotes: event.target.value })} />
            </section>
          </>
        )}
      </div>
    </HealthConsentGate>
  )
}

function PainPoints({ points, onChange }: { points: PainPoint[]; onChange: (points: PainPoint[]) => void }) {
  function remove(index: number) {
    const filled = Object.values(points[index]).some((text) => text?.trim())
    if (filled && !window.confirm(`Supprimer « ${points[index].zone || 'cette douleur'} » ?`)) return
    onChange(points.filter((_, i) => i !== index))
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-semibold">Douleurs et zones sensibles</h3>
      <p className="text-sm text-muted-foreground">
        Douleur forte, qui dure, qui réveille la nuit, après un choc récent, ou avec fourmillements ou perte de force : pas d’exercice sur cette zone, et
        orientez vers un médecin. Douleur dans la poitrine ou malaise : arrêt et aide médicale sans attendre.
      </p>
      {points.length === 0 ? <p className="text-sm text-muted-foreground">Aucune notée.</p> : null}
      {points.map((point, index) => (
        <div key={index} className="flex flex-col gap-3 rounded-lg border p-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {PAIN_FIELDS.map(({ key, label, placeholder }) => (
              <label key={key} className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
                {label}
                <Input className="h-11 text-foreground" placeholder={placeholder} value={point[key]} onChange={(event) => onChange(replaceAt(points, index, { [key]: event.target.value }))} />
              </label>
            ))}
          </div>
          <Button variant="destructive" className="h-11 self-end" aria-label={`Supprimer ${point.zone || 'cette douleur'}`} onClick={() => remove(index)}>
            Supprimer
          </Button>
        </div>
      ))}
      <Button variant="outline" className="h-11 self-start" onClick={() => onChange([...points, { zone: '', type: '', intensity: '', trigger: '' }])}>
        + Douleur
      </Button>
    </section>
  )
}

function SideSelect({ label, value, onChange }: { label: string; value: Side; onChange: (side: Side) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-36 shrink-0 data-[size=default]:h-11">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SIDES.map((side) => (
          <SelectItem key={side.value} value={side.value}>
            {side.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function MobilityTests({ rows, onChange }: { rows: MobilityRow[]; onChange: (rows: MobilityRow[]) => void }) {
  function remove(index: number) {
    const { test, score } = rows[index]
    if (score.trim() && !window.confirm(`Supprimer « ${test || 'ce test'} » et son résultat ?`)) return
    onChange(rows.filter((_, i) => i !== index))
  }

  return (
    <>
      <ul className="grid gap-2 lg:grid-cols-2">
        {rows.map((row, index) => {
          const name = row.test || `test ${index + 1}`
          return (
            <li key={index} className="flex flex-col gap-2 rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <Input className="h-11 min-w-0 flex-1 font-medium" aria-label={`Nom du test ${index + 1}`} placeholder="Nom du test" value={row.test} onChange={(event) => onChange(replaceAt(rows, index, { test: event.target.value }))} />
                <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`Supprimer ${name}`} onClick={() => remove(index)}>
                  <X />
                </Button>
              </div>
              <div className="flex gap-2">
                <Input className="h-11 min-w-0 flex-1" aria-label={`Résultat, ${name}`} placeholder="Résultat" value={row.score} onChange={(event) => onChange(replaceAt(rows, index, { score: event.target.value }))} />
                <SideSelect label={`Côté, ${name}`} value={row.side} onChange={(side) => onChange(replaceAt(rows, index, { side }))} />
              </div>
              {row.normal || row.alertLimit || row.targetArea ? (
                <p className="text-xs text-muted-foreground">
                  {row.targetArea ? <span className="block">Zone : {row.targetArea.replaceAll('+', ', ')}</span> : null}
                  {row.normal ? <span className="block">Bon : {row.normal}</span> : null}
                  {row.alertLimit ? <span className="block">À travailler : {row.alertLimit}</span> : null}
                </p>
              ) : null}
            </li>
          )
        })}
      </ul>
      <Button variant="outline" className="h-11 self-start" onClick={() => onChange([...rows, { targetArea: '', test: '', side: 'Bi', minutes: 2, score: '', alertLimit: '', normal: '' }])}>
        + Autre test
      </Button>
    </>
  )
}

function StiffMuscles({ rows, onChange }: { rows: MuscleRow[]; onChange: (rows: MuscleRow[]) => void }) {
  function remove(index: number) {
    if (rows[index].name.trim() && !window.confirm(`Supprimer « ${rows[index].name} » ?`)) return
    onChange(rows.filter((_, i) => i !== index))
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Muscles raides</p>
      {rows.map((row, index) => {
        const name = row.name || `muscle ${index + 1}`
        return (
          <div key={index} className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
            <Input className="h-11 min-w-40 flex-1" aria-label={`Nom du muscle ${index + 1}`} placeholder="Nom du muscle" value={row.name} onChange={(event) => onChange(replaceAt(rows, index, { name: event.target.value }))} />
            <SideSelect label={`Côté, ${name}`} value={row.side} onChange={(side) => onChange(replaceAt(rows, index, { side }))} />
            <Select value={row.level || NONE} onValueChange={(value) => onChange(replaceAt(rows, index, { level: value === NONE ? '' : (value as MuscleRow['level']) }))}>
              <SelectTrigger aria-label={`Raideur, ${name}`} className="w-32 data-[size=default]:h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Raideur</SelectItem>
                {MUSCLE_LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon" className="size-11" aria-label={`Supprimer ${name}`} onClick={() => remove(index)}>
              <X />
            </Button>
          </div>
        )
      })}
      <Button variant="outline" className="h-11 self-start" onClick={() => onChange([...rows, { name: '', side: 'Bi', level: '' }])}>
        + Muscle
      </Button>
    </div>
  )
}
