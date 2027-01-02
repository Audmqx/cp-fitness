import type { ProgramData } from '@/api/coachApi'

type Phases = Pick<ProgramData['phases'][number], 'label' | 'weeks'>[]

export interface ProgramPosition {
  /** `before` : pas encore commencé ; `after` : toutes les semaines sont passées. */
  state: 'before' | 'during' | 'after'
  /** Semaine en cours, à partir de 1. */
  week: number
  total: number
  phase: string
  start: Date
  /** Dernier jour du programme. */
  end: Date
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Nombre de jours entre deux dates, sans se tromper au changement d'heure. */
const daysBetween = (from: Date, to: Date) =>
  Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / DAY_MS)

/** Où en est le programme. Null sans date de début ou sans durée de phase. */
export function programPosition(startDate: string | null | undefined, phases: Phases | undefined, today: Date): ProgramPosition | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate ?? '')
  const weeks = (phases ?? []).map((phase) => Math.max(0, Math.round(Number(phase.weeks) || 0)))
  const total = weeks.reduce((sum, count) => sum + count, 0)
  if (!match || total === 0) return null
  const start = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + total * 7 - 1)
  const days = daysBetween(start, today)
  const week = Math.min(total, Math.max(1, Math.floor(days / 7) + 1))
  let last = 0
  const phase = (phases ?? []).find((_, index) => (last += weeks[index]) >= week)
  return { state: days < 0 ? 'before' : days >= total * 7 ? 'after' : 'during', week, total, phase: (phase?.label ?? '').trim(), start, end }
}

/** « Du 5 au 11 janvier » pour la semaine `index` du programme, ou vide sans date de début. */
export function weekPosition(startDate: string | null | undefined, index: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startDate ?? '')
  if (!match) return ''
  const day = (offset: number) =>
    new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + index * 7 + offset).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
  return `${day(0)} au ${day(6)}`
}

const longDate = (date: Date) => date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })

export function positionText(position: ProgramPosition): string {
  if (position.state === 'before') return `Début le ${longDate(position.start)}`
  if (position.state === 'after') return `Programme terminé le ${longDate(position.end)}`
  return [`Semaine ${position.week} sur ${position.total}`, position.phase].filter(Boolean).join(' · ')
}
