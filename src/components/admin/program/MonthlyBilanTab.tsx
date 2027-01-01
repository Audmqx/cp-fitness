import { TrendingDown, TrendingUp, X } from 'lucide-react'
import { Chart as ChartJS, Filler, Legend, LineElement, PointElement, RadialLinearScale, Tooltip } from 'chart.js'
import { Radar } from 'react-chartjs-2'
import '@/lib/chart-theme'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { HealthConsentGate } from '@/components/admin/program/HealthConsentGate'
import { WELLBEING_AXES } from '@/lib/protocols'

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend)

type Wellbeing = ProgramData['wellbeing']
type WellbeingScore = Wellbeing[string]
type Metric = ProgramData['monthlyMetrics'][number]

interface MonthlyBilanTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const DEFAULT_AXIS: WellbeingScore = { initial: 5, current: 5 }
const emptyMetric: Metric = { label: 'Nouvelle métrique', start: 0, current: 0, unit: '', step: 0.1, direction: 'down' }

export function MonthlyBilanTab({ client, program, onChange }: MonthlyBilanTabProps) {
  const wellbeing = program.wellbeing
  const metrics = program.monthlyMetrics

  function updateAxis(key: string, patch: Partial<WellbeingScore>) {
    const axis = wellbeing[key] ?? DEFAULT_AXIS
    onChange({ wellbeing: { ...wellbeing, [key]: { ...axis, ...patch } } })
  }

  function updateMetric(index: number, patch: Partial<Metric>) {
    onChange({ monthlyMetrics: metrics.map((metric, i) => (i === index ? { ...metric, ...patch } : metric)) })
  }

  function addMetric() {
    onChange({ monthlyMetrics: [...metrics, { ...emptyMetric }] })
  }

  function removeMetric(index: number) {
    onChange({ monthlyMetrics: metrics.filter((_, i) => i !== index) })
  }

  return (
    <HealthConsentGate consent={client.healthConsent}>
    <div className="flex flex-col gap-6">
      <section>
        <h3 className="mb-3 text-sm font-medium text-foreground">Bien-être</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {WELLBEING_AXES.map((axis) => {
            const value = wellbeing[axis.key] ?? DEFAULT_AXIS
            return (
              <div key={axis.key} className="rounded-lg border p-3">
                <Label>{axis.label}</Label>
                <div className="mt-2 flex items-center gap-2">
                  <span className="w-14 text-xs text-muted-foreground">Départ</span>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={value.initial}
                    onChange={(event) => updateAxis(axis.key, { initial: Number(event.target.value) })}
                    className="w-full accent-primary"
                  />
                  <span className="w-6 text-right text-sm">{value.initial}</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="w-14 text-xs text-muted-foreground">Actuel</span>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={value.current}
                    onChange={(event) => updateAxis(axis.key, { current: Number(event.target.value) })}
                    className="w-full accent-primary"
                  />
                  <span className="w-6 text-right text-sm">{value.current}</span>
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-4 h-64">
          <Radar
            data={{
              labels: WELLBEING_AXES.map((axis) => axis.label),
              datasets: [
                {
                  label: 'Départ',
                  data: WELLBEING_AXES.map((axis) => (wellbeing[axis.key] ?? DEFAULT_AXIS).initial),
                  borderColor: '#b6c4de',
                  backgroundColor: '#b6c4de33',
                },
                {
                  label: 'Actuel',
                  data: WELLBEING_AXES.map((axis) => (wellbeing[axis.key] ?? DEFAULT_AXIS).current),
                  borderColor: '#e6b04a',
                  backgroundColor: '#e6b04a33',
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              scales: { r: { min: 0, max: 10, ticks: { stepSize: 2, backdropColor: 'transparent' } } },
            }}
          />
        </div>
      </section>

      <section>
        <h3 className="text-sm font-medium text-foreground">Métriques personnalisées</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Visibles par vous seul. Pour une mesure que le client suit en graphique, utilisez l’onglet « Progression ».
        </p>
        <Table className="mt-3">
          <TableHeader>
            <TableRow>
              <TableHead>Label</TableHead>
              <TableHead>Unité</TableHead>
              <TableHead>Sens</TableHead>
              <TableHead>Départ</TableHead>
              <TableHead>Actuel</TableHead>
              <TableHead>Évolution</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {metrics.map((metric, index) => {
              const delta = metric.current - metric.start
              const goodDirection = metric.direction === 'up' ? delta > 0 : delta < 0
              const badgeVariant: 'default' | 'destructive' | 'secondary' =
                delta === 0 ? 'secondary' : goodDirection ? 'default' : 'destructive'
              return (
                <TableRow key={index}>
                  <TableCell>
                    <Input
                      className="min-w-32"
                      value={metric.label}
                      onChange={(event) => updateMetric(index, { label: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      className="w-16"
                      value={metric.unit}
                      onChange={(event) => updateMetric(index, { unit: event.target.value })}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label={metric.direction === 'up' ? 'Objectif : augmenter' : 'Objectif : diminuer'}
                      title={metric.direction === 'up' ? 'Objectif : augmenter' : 'Objectif : diminuer'}
                      onClick={() => updateMetric(index, { direction: metric.direction === 'up' ? 'down' : 'up' })}
                    >
                      {metric.direction === 'up' ? <TrendingUp /> : <TrendingDown />}
                    </Button>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      step={metric.step || 0.1}
                      className="w-20"
                      value={metric.start}
                      onChange={(event) => updateMetric(index, { start: Number(event.target.value) })}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      step={metric.step || 0.1}
                      className="w-20"
                      value={metric.current}
                      onChange={(event) => updateMetric(index, { current: Number(event.target.value) })}
                    />
                  </TableCell>
                  <TableCell>
                    <Badge variant={badgeVariant}>
                      {delta > 0 ? '+' : ''}
                      {delta} {metric.unit}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button aria-label="Supprimer" variant="destructive" size="icon-sm" onClick={() => removeMetric(index)}>
                      <X />
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <Button variant="outline" size="sm" onClick={addMetric} className="mt-2">
          + Métrique
        </Button>
      </section>
    </div>
    </HealthConsentGate>
  )
}
