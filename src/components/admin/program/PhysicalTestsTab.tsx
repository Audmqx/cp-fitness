import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { HealthConsentGate } from '@/components/admin/program/HealthConsentGate'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import type { CardioTestRow, StrengthTestRow } from '@/lib/protocols'

interface PhysicalTestsTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const CARDIO_LEVEL_OPTIONS: CardioTestRow['level'][] = ['Débutant', 'Intermédiaire', 'Avancé', 'Tous niveaux']
const SIDE_OPTIONS: StrengthTestRow['side'][] = ['Bi', 'Droit', 'Gauche']

const emptyCardio: CardioTestRow = { test: '', level: 'Débutant', minutes: 8, result: '', interpretation: '' }
const emptyStrength: StrengthTestRow = { test: '', side: 'Bi', minutes: 2, score: '', alertLimit: '', normal: '' }

export function PhysicalTestsTab({ client, program, onChange }: PhysicalTestsTabProps) {
  const tests = program.physicalTests

  function update(patch: Partial<ProgramData['physicalTests']>) {
    onChange({ physicalTests: { ...tests, ...patch } })
  }

  function updateCardio(index: number, patch: Partial<CardioTestRow>) {
    update({ cardio: tests.cardio.map((row, i) => (i === index ? { ...row, ...patch } : row)) })
  }

  function updateStrength(index: number, patch: Partial<StrengthTestRow>) {
    update({ strength: tests.strength.map((row, i) => (i === index ? { ...row, ...patch } : row)) })
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        Visibles par vous seul. Un test chiffré que vous referez plus tard se note dans l’onglet « Progression » : le client en verra la courbe.
      </p>
      <section>
        <h3 className="mb-2 text-sm font-semibold">Test cardiovasculaire</h3>
        <HealthConsentGate consent={client.healthConsent}>
        <div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Test</TableHead>
                <TableHead>Niveau</TableHead>
                <TableHead>Résultat mesuré</TableHead>
                <TableHead>Interprétation</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {tests.cardio.map((row, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Input
                      className="min-w-48"
                      value={row.test}
                      onChange={(event) => updateCardio(index, { test: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Select
                      value={row.level}
                      onValueChange={(value: CardioTestRow['level']) => updateCardio(index, { level: value })}
                    >
                      <SelectTrigger className="min-w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CARDIO_LEVEL_OPTIONS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      className="min-w-32"
                      value={row.result}
                      onChange={(event) => updateCardio(index, { result: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      className="min-w-40"
                      value={row.interpretation}
                      onChange={(event) => updateCardio(index, { interpretation: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      aria-label="Supprimer"
                      variant="destructive"
                      size="icon-sm"
                      onClick={() => update({ cardio: tests.cardio.filter((_, i) => i !== index) })}
                    >
                      <X />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Button variant="outline" size="sm" onClick={() => update({ cardio: [...tests.cardio, { ...emptyCardio }] })} className="mt-2">
          + Ajouter un test cardio
        </Button>
        </div>
        </HealthConsentGate>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Tests de force fonctionnelle</h3>
        <HealthConsentGate consent={client.healthConsent}>
        <div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Test</TableHead>
                <TableHead>Côté</TableHead>
                <TableHead>Score mesuré</TableHead>
                <TableHead>Limite alerte</TableHead>
                <TableHead>Normale</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {tests.strength.map((row, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Input
                      className="min-w-48"
                      value={row.test}
                      onChange={(event) => updateStrength(index, { test: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Select
                      value={row.side}
                      onValueChange={(value: StrengthTestRow['side']) => updateStrength(index, { side: value })}
                    >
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
                      placeholder="Ex: 45 sec"
                      value={row.score}
                      onChange={(event) => updateStrength(index, { score: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      className="min-w-40 text-destructive"
                      value={row.alertLimit}
                      onChange={(event) => updateStrength(index, { alertLimit: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      className="min-w-40 text-emerald-500"
                      value={row.normal}
                      onChange={(event) => updateStrength(index, { normal: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      aria-label="Supprimer"
                      variant="destructive"
                      size="icon-sm"
                      onClick={() => update({ strength: tests.strength.filter((_, i) => i !== index) })}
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
          onClick={() => update({ strength: [...tests.strength, { ...emptyStrength }] })}
          className="mt-2"
        >
          + Ajouter un test
        </Button>
        </div>
        </HealthConsentGate>
      </section>
    </div>
  )
}
