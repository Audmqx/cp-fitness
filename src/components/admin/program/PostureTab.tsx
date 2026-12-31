import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { isMinor } from '@/lib/minors'
import { HealthConsentGate } from '@/components/admin/program/HealthConsentGate'
import { PROTOCOL_LEVELS, POSTURE_BACK_OPTIONS, POSTURE_FRONT_OPTIONS, POSTURE_PROFILE_OPTIONS, protocolCardio, protocolMobility, protocolStrength, type MobilityRow, type MuscleRow } from '@/lib/protocols'

type Posture = ProgramData['postureProtocol']
type PainPoint = ProgramData['painPoints'][number]

interface PostureTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const SIDE_OPTIONS: MobilityRow['side'][] = ['Bi', 'Droit', 'Gauche']
const MUSCLE_LEVEL_OPTIONS: Exclude<MuscleRow['level'], ''>[] = ['Léger', 'Modéré', 'Important']

const emptyMobility: MobilityRow = { targetArea: '', test: '', side: 'Bi', minutes: 2, score: '', alertLimit: '', normal: '' }
const emptyMuscle: MuscleRow = { name: '', side: 'Bi', level: '' }
const emptyPainPoint: PainPoint = { zone: '', type: '', intensity: '', trigger: '' }

export function PostureTab({ client, program, onChange }: PostureTabProps) {
  // Pour un mineur, seules les douleurs se notent ici.
  const minor = isMinor(client.age)
  const posture = program.postureProtocol
  const painPoints = program.painPoints

  function update(patch: Partial<Posture>) {
    onChange({ postureProtocol: { ...posture, ...patch } })
  }

  function loadProtocol(level: number) {
    if (posture.mobility.length > 0) {
      const confirmed = window.confirm('Charger ce protocole ? Cela remplace les listes de mobilité, force et cardio actuelles.')
      if (!confirmed) return
    }
    onChange({
      postureProtocol: { ...posture, mobility: protocolMobility(level) },
      physicalTests: { cardio: protocolCardio(level), strength: protocolStrength(level) },
    })
  }

  function updateMobility(index: number, patch: Partial<MobilityRow>) {
    update({ mobility: posture.mobility.map((row, i) => (i === index ? { ...row, ...patch } : row)) })
  }

  function updateMuscle(index: number, patch: Partial<MuscleRow>) {
    update({ muscle: posture.muscle.map((row, i) => (i === index ? { ...row, ...patch } : row)) })
  }

  function updatePainPoint(index: number, patch: Partial<PainPoint>) {
    onChange({ painPoints: painPoints.map((row, i) => (i === index ? { ...row, ...patch } : row)) })
  }

  return (
    <HealthConsentGate consent={client.healthConsent}>
    <div className="flex flex-col gap-6">
      {minor ? null : (
      <>
      <section>
        <h3 className="mb-2 text-sm font-semibold">Protocole de bilan</h3>
        <div className="flex flex-wrap gap-2">
          {PROTOCOL_LEVELS.map((protocol) => (
            <Button key={protocol.key} variant="outline" size="sm" onClick={() => loadProtocol(protocol.level)}>
              {protocol.label}
            </Button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Posture globale</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label>Vue de face</Label>
            <Select value={posture.frontView || undefined} onValueChange={(value) => update({ frontView: value })}>
              <SelectTrigger>
                <SelectValue placeholder="— Sélectionner —" />
              </SelectTrigger>
              <SelectContent>
                {POSTURE_FRONT_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Vue de profil</Label>
            <Select value={posture.sideView || undefined} onValueChange={(value) => update({ sideView: value })}>
              <SelectTrigger>
                <SelectValue placeholder="— Sélectionner —" />
              </SelectTrigger>
              <SelectContent>
                {POSTURE_PROFILE_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Vue de dos</Label>
            <Select value={posture.backView || undefined} onValueChange={(value) => update({ backView: value })}>
              <SelectTrigger>
                <SelectValue placeholder="— Sélectionner —" />
              </SelectTrigger>
              <SelectContent>
                {POSTURE_BACK_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-3 flex flex-col gap-1.5">
          <Label>Observation libre</Label>
          <Textarea value={posture.observation} onChange={(event) => update({ observation: event.target.value })} />
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Mobilité articulaire</h3>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mouvement / Test</TableHead>
                <TableHead>Articulations ciblées</TableHead>
                <TableHead>Côté</TableHead>
                <TableHead>Score mesuré</TableHead>
                <TableHead>Limite alerte</TableHead>
                <TableHead>Normale</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {posture.mobility.map((row, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Input
                      className="min-w-40"
                      value={row.test}
                      onChange={(event) => updateMobility(index, { test: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      className="min-w-40"
                      value={row.targetArea}
                      onChange={(event) => updateMobility(index, { targetArea: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Select value={row.side} onValueChange={(value: MobilityRow['side']) => updateMobility(index, { side: value })}>
                      <SelectTrigger className="min-w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SIDE_OPTIONS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      className="min-w-28"
                      placeholder="Ex: 12 cm"
                      value={row.score}
                      onChange={(event) => updateMobility(index, { score: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      className="min-w-40 text-destructive"
                      value={row.alertLimit}
                      onChange={(event) => updateMobility(index, { alertLimit: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      className="min-w-40 text-emerald-500"
                      value={row.normal}
                      onChange={(event) => updateMobility(index, { normal: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      aria-label="Supprimer"
                      variant="destructive"
                      size="icon-sm"
                      onClick={() => update({ mobility: posture.mobility.filter((_, i) => i !== index) })}
                    >
                      <X />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => update({ mobility: [...posture.mobility, { ...emptyMobility }] })}
          className="mt-2"
        >
          + Ajouter une articulation
        </Button>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Muscles raccourcis / hypertoniques identifiés</h3>
        <div className="flex flex-col gap-2">
          {posture.muscle.map((row, index) => (
            <div key={index} className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
              <Input
                className="flex-1"
                placeholder="Nom du muscle"
                value={row.name}
                onChange={(event) => updateMuscle(index, { name: event.target.value })}
              />
              <Select value={row.side} onValueChange={(value: MuscleRow['side']) => updateMuscle(index, { side: value })}>
                <SelectTrigger className="w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SIDE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={row.level || undefined}
                onValueChange={(value: MuscleRow['level']) => updateMuscle(index, { level: value })}
              >
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="—" />
                </SelectTrigger>
                <SelectContent>
                  {MUSCLE_LEVEL_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                aria-label="Supprimer"
                variant="destructive"
                size="icon-sm"
                onClick={() => update({ muscle: posture.muscle.filter((_, i) => i !== index) })}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => update({ muscle: [...posture.muscle, { ...emptyMuscle }] })} className="self-start">
            + Ajouter un muscle
          </Button>
        </div>
      </section>

      </>
      )}

      <section>
        <h3 className="mb-2 text-sm font-semibold">Douleurs / zones sensibles actuelles</h3>
        <div className="flex flex-col gap-2">
          {painPoints.length === 0 && <p className="text-sm text-muted-foreground">Aucune douleur signalée.</p>}
          {painPoints.map((row, index) => (
            <div key={index} className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
              <Input
                className="flex-1"
                placeholder="Zone"
                value={row.zone}
                onChange={(event) => updatePainPoint(index, { zone: event.target.value })}
              />
              <Input
                className="flex-1"
                placeholder="Type"
                value={row.type}
                onChange={(event) => updatePainPoint(index, { type: event.target.value })}
              />
              <Input
                className="flex-1"
                placeholder="Intensité"
                value={row.intensity}
                onChange={(event) => updatePainPoint(index, { intensity: event.target.value })}
              />
              <Input
                className="flex-1"
                placeholder="Déclencheur"
                value={row.trigger}
                onChange={(event) => updatePainPoint(index, { trigger: event.target.value })}
              />
              <Button
                aria-label="Supprimer"
                variant="destructive"
                size="icon-sm"
                onClick={() => onChange({ painPoints: painPoints.filter((_, i) => i !== index) })}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onChange({ painPoints: [...painPoints, { ...emptyPainPoint }] })}
            className="self-start"
          >
            + Ajouter une zone douloureuse
          </Button>
        </div>
      </section>

      {minor ? null : (
      <section>
        <h3 className="mb-2 text-sm font-semibold">Points d'attention & recommandations</h3>
        <Textarea value={posture.attentionNotes} onChange={(event) => update({ attentionNotes: event.target.value })} />
      </section>
      )}
    </div>
    </HealthConsentGate>
  )
}
