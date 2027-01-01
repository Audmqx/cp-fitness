import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import '@/lib/chart-theme'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { isMinor } from '@/lib/minors'
import { HealthConsentGate } from '@/components/admin/program/HealthConsentGate'
import { MeasuresSection } from '@/components/admin/program/MeasuresSection'
import type { ClientProfile, ProgramData } from '@/api/coachApi'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

type LoadLine = ProgramData['loadProgress'][number]

interface ProgressTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

export function ProgressTab({ client, program, onChange }: ProgressTabProps) {
  const lines = program.loadProgress

  function update(index: number, patch: Partial<LoadLine>) {
    onChange({ loadProgress: lines.map((line, i) => (i === index ? { ...line, ...patch } : line)) })
  }

  function updateValue(index: number, weekIndex: number, value: string) {
    const values = lines[index].values.map((v, i) => (i === weekIndex ? (value === '' ? null : Number(value)) : v))
    update(index, { values })
  }

  return (
    <div className="flex flex-col gap-6">
      {isMinor(client.age) ? null : (
      <section className="rounded-lg border p-4">
        <h3 className="mb-3 text-sm font-semibold">Mesures et tests</h3>
        <HealthConsentGate consent={client.healthConsent}>
          <MeasuresSection client={client} program={program} onChange={(measureLog) => onChange({ measureLog })} />
        </HealthConsentGate>
      </section>
      )}

      <div>
        <h3 className="text-sm font-semibold">Charges par semaine</h3>
        <p className="mt-1 text-sm text-muted-foreground">Le client voit aussi ces courbes dans « Mon parcours ».</p>
      </div>
      {lines.map((line, index) => (
        <div key={index} className="rounded-lg border p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Libellé</Label>
              <Input value={line.label} onChange={(event) => update(index, { label: event.target.value })} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Couleur</Label>
              <Input
                type="color"
                className="w-16"
                value={line.color || '#2563eb'}
                onChange={(event) => update(index, { color: event.target.value })}
              />
            </div>
            <Button variant="destructive" size="sm" onClick={() => onChange({ loadProgress: lines.filter((_, i) => i !== index) })}>
              Supprimer
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {line.values.map((value, weekIndex) => (
              <div key={weekIndex} className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">S{weekIndex + 1}</Label>
                <Input
                  className="w-20"
                  type="number"
                  value={value ?? ''}
                  onChange={(event) => updateValue(index, weekIndex, event.target.value)}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <Button variant="outline" size="sm" onClick={() => update(index, { values: [...line.values, null] })}>
              + Semaine
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => update(index, { values: line.values.slice(0, -1) })}
              disabled={line.values.length <= 1}
            >
              - Semaine
            </Button>
          </div>

          <div className="mt-4 h-48">
            <Line
              data={{
                labels: line.values.map((_, i) => `S${i + 1}`),
                datasets: [
                  {
                    label: line.label || 'Charge',
                    data: line.values,
                    borderColor: line.color || '#2563eb',
                    backgroundColor: line.color || '#2563eb',
                    spanGaps: true,
                  },
                ],
              }}
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }}
            />
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        onClick={() => onChange({ loadProgress: [...lines, { label: '', values: [null], color: '#2563eb' }] })}
        className="self-start"
      >
        + Ajouter une ligne
      </Button>
    </div>
  )
}
