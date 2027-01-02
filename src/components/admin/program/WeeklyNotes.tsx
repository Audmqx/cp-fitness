import { X } from 'lucide-react'
import type { ClientProfile, ProgramData } from '@/api/coachApi'
import { HealthConsentNotice } from '@/components/admin/program/HealthConsentGate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { weekPosition } from '@/lib/program-weeks'

type WeeklyTracking = ProgramData['weeklyTracking']
type Week = WeeklyTracking['weeks'][number]

interface WeeklyNotesProps {
  client: ClientProfile
  program: ProgramData
  onChange: (patch: Partial<ProgramData>) => void
}

const FATIGUE_SCALE = [1, 2, 3, 4, 5]
const DEFAULT_WEEKS = 8

const isNoted = (week: Week) => week.daysDone.some(Boolean) || week.fatigueScore > 0 || week.comment.trim() !== ''

/** Semaines notées par le coach, pour un client suivi sans l'application ou pour garder un commentaire. */
export function WeeklyNotes({ client, program, onChange }: WeeklyNotesProps) {
  const { dayLabels, weeks: stored } = program.weeklyTracking
  // Fatigue et commentaire : seulement avec l'accord santé du client.
  const locked = client.healthConsent.status !== 'granted'
  const weeks: Week[] = Array.from({ length: Math.max(DEFAULT_WEEKS, stored.length) }, (_, index) => {
    const week = stored[index]
    return { fatigueScore: week?.fatigueScore ?? 0, comment: week?.comment ?? '', daysDone: dayLabels.map((_, day) => week?.daysDone[day] ?? false) }
  })
  const noted = weeks.filter(isNoted).length

  function commit(patch: Partial<WeeklyTracking>) {
    onChange({ weeklyTracking: { dayLabels, weeks, ...patch } })
  }

  function updateWeek(index: number, patch: Partial<Week>) {
    commit({ weeks: weeks.map((week, i) => (i === index ? { ...week, ...patch } : week)) })
  }

  function removeDay(day: number) {
    if (weeks.some((week) => week.daysDone[day]) && !window.confirm(`Retirer « ${dayLabels[day]} » et ses cases cochées ?`)) return
    commit({
      dayLabels: dayLabels.filter((_, i) => i !== day),
      weeks: weeks.map((week) => ({ ...week, daysDone: week.daysDone.filter((_, i) => i !== day) })),
    })
  }

  return (
    <details className="rounded-lg border px-4">
      <summary className="flex min-h-12 cursor-pointer justify-between gap-3 after:text-primary after:content-['▾'] items-center text-sm font-medium">
        Mes notes de semaine{noted > 0 ? ` (${noted} semaine${noted > 1 ? 's' : ''} notée${noted > 1 ? 's' : ''})` : ''}
      </summary>
      <div className="flex flex-col gap-4 pb-4">
        <p className="text-sm text-muted-foreground">
          Facultatif, visible par vous seul : un commentaire, ou les séances d’un client qui n’utilise pas l’application. Les numéros suivent les semaines du programme.
        </p>
        {locked ? (
          <HealthConsentNotice consent={client.healthConsent} lockedText="Sans l’accord du client, la fatigue et le commentaire sont bloqués. Vous pouvez toujours cocher les jours." />
        ) : null}
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-2 text-sm font-medium">Ses jours de séance</legend>
          {dayLabels.map((label, day) => (
            <span key={day} className="flex items-center gap-1">
              <Input className="h-11 w-28" aria-label={`Jour ${day + 1}`} value={label} onChange={(event) => commit({ dayLabels: dayLabels.map((old, i) => (i === day ? event.target.value : old)) })} />
              {dayLabels.length > 1 ? (
                <Button variant="ghost" size="icon" className="size-11" aria-label={`Retirer ${label || 'ce jour'}`} onClick={() => removeDay(day)}>
                  <X />
                </Button>
              ) : null}
            </span>
          ))}
          <Button variant="outline" className="h-11" onClick={() => commit({ dayLabels: [...dayLabels, ''], weeks: weeks.map((week) => ({ ...week, daysDone: [...week.daysDone, false] })) })}>
            + Jour
          </Button>
        </fieldset>
        <ul className="divide-y">
          {weeks.map((week, index) => (
            <li key={index} className="flex flex-col gap-2 py-3 lg:flex-row lg:items-center lg:gap-4">
              <span className="text-sm font-medium lg:w-44 lg:shrink-0">
                Semaine {index + 1}
                <span className="block font-normal text-muted-foreground">{weekPosition(program.startDate, index)}</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {week.daysDone.map((done, day) => (
                  <Button
                    key={day}
                    variant={done ? 'default' : 'outline'}
                    className="h-11"
                    aria-pressed={done}
                    aria-label={`Semaine ${index + 1}, ${dayLabels[day]} : séance faite`}
                    onClick={() => updateWeek(index, { daysDone: week.daysDone.map((old, i) => (i === day ? !old : old)) })}
                  >
                    {dayLabels[day] || `Jour ${day + 1}`}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1 text-sm">
                <span className="mr-1 text-muted-foreground">Fatigue</span>
                {FATIGUE_SCALE.map((value) => (
                  <Button
                    key={value}
                    variant={week.fatigueScore === value ? 'default' : 'outline'}
                    size="icon"
                    className="size-11 lg:size-9"
                    aria-pressed={week.fatigueScore === value}
                    aria-label={`Semaine ${index + 1}, fatigue ${value} sur 5`}
                    disabled={locked}
                    onClick={() => updateWeek(index, { fatigueScore: week.fatigueScore === value ? 0 : value })}
                  >
                    {value}
                  </Button>
                ))}
              </div>
              <Input
                className="h-11 lg:flex-1"
                aria-label={`Semaine ${index + 1}, commentaire`}
                placeholder="Commentaire"
                disabled={locked}
                value={week.comment}
                onChange={(event) => updateWeek(index, { comment: event.target.value })}
              />
            </li>
          ))}
        </ul>
        <Button variant="outline" className="h-11 self-start" onClick={() => commit({ weeks: [...weeks, { daysDone: dayLabels.map(() => false), fatigueScore: 0, comment: '' }] })}>
          + Semaine
        </Button>
      </div>
    </details>
  )
}
