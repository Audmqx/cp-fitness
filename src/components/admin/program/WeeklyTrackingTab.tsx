import { Check, X } from 'lucide-react'
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'
import '@/lib/chart-theme'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { WeeksFromSessions } from '@/components/admin/program/WeeksFromSessions'
import { HealthConsentNotice } from '@/components/admin/program/HealthConsentGate'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend)

type WeeklyTracking = ProgramData['weeklyTracking']
type Week = WeeklyTracking['weeks'][number]

interface WeeklyTrackingTabProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const WEEK_COUNT = 8
const FATIGUE_SCALE = [0, 1, 2, 3, 4, 5]

function emptyWeek(dayCount: number): Week {
  return { daysDone: Array.from({ length: dayCount }, () => false), fatigueScore: 0, comment: '' }
}

function attendanceColor(done: number, total: number) {
  if (total === 0 || done === 0) return '#ff8a80'
  const ratio = done / total
  if (ratio >= 1) return '#5fcf9a'
  if (ratio >= 0.67) return '#e6b04a'
  if (ratio >= 0.34) return '#EF9F27'
  return '#ff8a80'
}

export function WeeklyTrackingTab({ client, program, onChange }: WeeklyTrackingTabProps) {
  const tracking = program.weeklyTracking
  // Fatigue et commentaire : seulement avec l'accord santé du client.
  const locked = client.healthConsent.status !== 'granted'
  const dayCount = tracking.dayLabels.length
  const weeks: Week[] = Array.from({ length: Math.max(WEEK_COUNT, tracking.weeks.length) }, (_, index) => {
    const week = tracking.weeks[index] ?? emptyWeek(dayCount)
    return { ...week, daysDone: Array.from({ length: dayCount }, (_, day) => week.daysDone[day] ?? false) }
  })

  function commit(patch: Partial<WeeklyTracking>) {
    onChange({ weeklyTracking: { dayLabels: tracking.dayLabels, weeks, ...patch } })
  }

  function updateWeek(index: number, patch: Partial<Week>) {
    commit({ weeks: weeks.map((week, i) => (i === index ? { ...week, ...patch } : week)) })
  }

  function toggleDay(weekIndex: number, dayIndex: number) {
    const week = weeks[weekIndex]
    updateWeek(weekIndex, { daysDone: week.daysDone.map((done, i) => (i === dayIndex ? !done : done)) })
  }

  function setFatigue(weekIndex: number, value: number) {
    const week = weeks[weekIndex]
    updateWeek(weekIndex, { fatigueScore: week.fatigueScore === value ? 0 : value })
  }

  function updateDayLabel(dayIndex: number, label: string) {
    commit({ dayLabels: tracking.dayLabels.map((l, i) => (i === dayIndex ? label : l)) })
  }

  function addDay() {
    commit({
      dayLabels: [...tracking.dayLabels, ''],
      weeks: weeks.map((week) => ({ ...week, daysDone: [...week.daysDone, false] })),
    })
  }

  function removeDay(dayIndex: number) {
    if (tracking.dayLabels.length <= 1) return
    commit({
      dayLabels: tracking.dayLabels.filter((_, i) => i !== dayIndex),
      weeks: weeks.map((week) => ({ ...week, daysDone: week.daysDone.filter((_, i) => i !== dayIndex) })),
    })
  }

  const weekLabels = weeks.map((_, i) => `S${i + 1}`)
  const attendanceData = weeks.map((week) => week.daysDone.filter(Boolean).length)
  const fatigueData = weeks.map((week) => (week.fatigueScore > 0 ? week.fatigueScore : null))

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h2 className="font-medium">D’après ses séances</h2>
        <WeeksFromSessions clientId={client.id} healthAllowed={!locked} />
      </section>
      <h2 className="font-medium">Vos notes et vos jours cochés à la main</h2>
      {locked ? (
        <HealthConsentNotice
          consent={client.healthConsent}
          lockedText="Sans l’accord du client, la fatigue et le commentaire sont bloqués. Vous pouvez toujours cocher les jours."
        />
      ) : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Semaine</TableHead>
            {tracking.dayLabels.map((label, dayIndex) => (
              <TableHead key={dayIndex}>
                <div className="flex items-center gap-1">
                  <Input
                    className="h-7 w-28 text-xs"
                    value={label}
                    onChange={(event) => updateDayLabel(dayIndex, event.target.value)}
                  />
                  {tracking.dayLabels.length > 1 && (
                    <Button aria-label="Supprimer" variant="destructive" size="icon-xs" onClick={() => removeDay(dayIndex)}>
                      <X />
                    </Button>
                  )}
                </div>
              </TableHead>
            ))}
            <TableHead>
              <Button variant="outline" size="sm" onClick={addDay}>
                + Jour
              </Button>
            </TableHead>
            <TableHead>Fatigue</TableHead>
            <TableHead>Commentaire</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {weeks.map((week, weekIndex) => (
            <TableRow key={weekIndex}>
              <TableCell className="font-medium">S{weekIndex + 1}</TableCell>
              {week.daysDone.map((done, dayIndex) => (
                <TableCell key={dayIndex}>
                  <Button
                    variant={done ? 'default' : 'outline'}
                    size="icon-sm"
                    aria-pressed={done}
                    aria-label={`Semaine ${weekIndex + 1}, ${tracking.dayLabels[dayIndex]} : séance faite`}
                    onClick={() => toggleDay(weekIndex, dayIndex)}
                  >
                    {done ? <Check className="size-4" /> : null}
                  </Button>
                </TableCell>
              ))}
              <TableCell />
              <TableCell>
                <div className="flex gap-1">
                  {FATIGUE_SCALE.map((value) => (
                    <Button
                      key={value}
                      variant={week.fatigueScore === value ? 'default' : 'outline'}
                      size="icon-xs"
                      aria-pressed={week.fatigueScore === value}
                      aria-label={`Semaine ${weekIndex + 1}, fatigue ${value} sur 5`}
                      disabled={locked}
                      onClick={() => setFatigue(weekIndex, value)}
                    >
                      {value}
                    </Button>
                  ))}
                </div>
              </TableCell>
              <TableCell>
                <Input
                  className="min-w-40"
                  disabled={locked}
                  value={week.comment}
                  onChange={(event) => updateWeek(weekIndex, { comment: event.target.value })}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium text-foreground">Assiduité</p>
          <div className="h-48">
            <Bar
              data={{
                labels: weekLabels,
                datasets: [
                  {
                    label: 'Jours faits',
                    data: attendanceData,
                    backgroundColor: attendanceData.map((done) => attendanceColor(done, dayCount)),
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true, max: dayCount || undefined, ticks: { stepSize: 1 } } },
              }}
            />
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-foreground">Fatigue</p>
          <div className="h-48">
            <Line
              data={{
                labels: weekLabels,
                datasets: [
                  {
                    label: 'Fatigue',
                    data: fatigueData,
                    borderColor: '#ff8a80',
                    backgroundColor: '#ff8a80',
                    spanGaps: true,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { min: 0, max: 5, ticks: { stepSize: 1 } } },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
