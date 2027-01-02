import { isoDay } from './photos.ts'

/** Mêmes durées que `App\Services\Retention` côté serveur et que la politique de confidentialité. */
const HEALTH_MONTHS = 3
const ACCOUNT_MONTHS = 12
const NO_FOLLOW_UP_MONTHS = 3
export const OLDEST_END_DAYS = 79

/** Même jour, `months` mois plus tard, ou dernier jour du mois ; puis le lendemain. */
function dayAfter(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const lastDay = new Date(year, month - 1 + months + 1, 0).getDate()
  return isoDay(new Date(year, month - 1 + months, Math.min(day, lastDay) + 1))
}

/** Premiers jours d'effacement. `health` : null quand tout part en même temps. */
export function erasureDates(endedOn: string, noFollowUp: boolean): { health: string | null; account: string } {
  return noFollowUp
    ? { health: null, account: dayAfter(endedOn, NO_FOLLOW_UP_MONTHS) }
    : { health: dayAfter(endedOn, HEALTH_MONTHS), account: dayAfter(endedOn, ACCOUNT_MONTHS) }
}

/** Accompagnement déjà terminé à cette date. */
export function hasEnded(endedOn: string | null, today: Date): boolean {
  return endedOn !== null && endedOn <= isoDay(today)
}
