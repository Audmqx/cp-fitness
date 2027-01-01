import type { ProgramData, ProgramSession } from '@/api/coachApi'
import { normalize } from './library.ts'

export interface PerformedSession {
  /** Absent d'une séance envoyée par une ancienne version. */
  sessionId?: string | null
  sessionLabel: string | null
  performedAt: string
}

/** Une ligne de la semaine affichée au client. */
export interface WeekRow {
  date: Date
  text: string
  /** Séance du programme reconnue dans le texte du coach. */
  sessionId: string | null
  doneAt: Date | null
}

export interface Suggestion {
  sessionId: string
  /** `today` : prévue aujourd'hui ; `next` : la suivante ; `start` : aucun repère, première du programme. */
  kind: 'today' | 'next' | 'start'
  /** Jour prévu de la séance suivante, si le planning le dit. */
  date: Date | null
}

type Schedule = ProgramData['weeklySchedule']
type SessionRef = Pick<ProgramSession, 'id' | 'label'>

const DAY = /\b(lun|mar|mer|jeu|ven|sam|dim)(?:di|credi|dredi|edi|anche)?s?\b/g
const DAY_RANGE = /\b(lun|mar|mer|jeu|ven|sam|dim)[a-z]*\s+au\s+(lun|mar|mer|jeu|ven|sam|dim)[a-z]*/g
const SHORT_DAYS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim']

/** Jours cités par le coach (0 = lundi). Vide si le texte ne nomme aucun jour. */
export function dayIndexes(text: string): number[] {
  const clean = normalize(text)
  if (/\b(tous les|chaque) jours?\b/.test(clean)) return [0, 1, 2, 3, 4, 5, 6]
  const ranges = [...clean.matchAll(DAY_RANGE)].flatMap((range) => {
    const from = SHORT_DAYS.indexOf(range[1])
    const length = (SHORT_DAYS.indexOf(range[2]) - from + 7) % 7
    return Array.from({ length: length + 1 }, (_, step) => (from + step) % 7)
  })
  const alone = [...clean.replace(DAY_RANGE, ' ').matchAll(DAY)].map((match) => SHORT_DAYS.indexOf(match[1]))
  return [...new Set([...ranges, ...alone])].sort()
}

const words = (text: string) => normalize(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/** Séance dont le nom complet figure dans le texte ; le nom le plus long l'emporte. */
export function matchSession<T extends SessionRef>(text: string, sessions: T[]): T | null {
  const clean = words(text)
  return sessions
    .filter((session) => {
      const label = words(session.label)
      // Un nom d'une lettre (« A ») se confondrait avec un mot de la phrase.
      return label !== '' && (clean === label || (label.length > 1 && ` ${clean} `.includes(` ${label} `)))
    })
    .reduce<T | null>((best, session) => (!best || words(session.label).length > words(best.label).length ? session : best), null)
}

/** Séance désignée par une ligne du planning : celle choisie par le coach, sinon celle nommée dans le texte. */
export function linkedSession<T extends SessionRef>(item: Pick<Schedule[number], 'description' | 'sessionId'>, sessions: T[]): T | null {
  return sessions.find((session) => session.id === item.sessionId) ?? matchSession(item.description ?? '', sessions)
}

export function sameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString()
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

function monday(date: Date): Date {
  return addDays(date, -((date.getDay() + 6) % 7))
}

/** Semaine prévue, ou `null` si une ligne du planning ne nomme pas de jour : mieux vaut ne rien afficher qu'une semaine fausse. */
function plannedWeek(schedule: Schedule, sessions: SessionRef[], start: Date): WeekRow[] | null {
  const items = schedule.filter((item) => (item.description ?? '').trim() !== '')
  const days = items.map((item) => dayIndexes(item.day ?? ''))
  if (items.length === 0 || days.some((indexes) => indexes.length === 0)) return null
  return items
    .flatMap((item, index) =>
      days[index].map((day) => ({
        date: addDays(start, day),
        text: item.description.trim(),
        sessionId: linkedSession(item, sessions)?.id ?? null,
        doneAt: null,
      })),
    )
    .sort((a, b) => a.date.getTime() - b.date.getTime())
}

function sessionOf(performed: PerformedSession, sessions: SessionRef[]): SessionRef | undefined {
  return (
    sessions.find((session) => session.id === performed.sessionId) ??
    sessions.find((session) => words(session.label) === words(performed.sessionLabel ?? ''))
  )
}

/**
 * Séance avancée à la veille : elle compte pour le jour prévu, sinon le client la referait le lendemain sans
 * récupération. Un planning qui la prévoit deux jours de suite est respecté.
 */
function doneDayBefore(row: WeekRow, rows: WeekRow[], performed: PerformedSession[], sessions: SessionRef[]): Date | null {
  const before = addDays(row.date, -1)
  if (rows.some((other) => other.sessionId === row.sessionId && other.date.getDay() === before.getDay())) return null
  const done = performed.find((item) => sessionOf(item, sessions)?.id === row.sessionId && sameDay(new Date(item.performedAt), before))
  return done ? new Date(done.performedAt) : null
}

/** Semaine de `now` : le planning du coach, avec les séances déjà faites. `null` sans planning lisible. */
export function currentWeek(
  schedule: Schedule,
  sessions: SessionRef[],
  performed: PerformedSession[],
  now: Date,
): WeekRow[] | null {
  const start = monday(now)
  const rows = plannedWeek(schedule, sessions, start)
  if (!rows) return null
  const end = addDays(start, 7)
  const waiting = performed
    .map((item) => ({ date: new Date(item.performedAt), label: item.sessionLabel?.trim() || 'Séance', sessionId: sessionOf(item, sessions)?.id ?? null }))
    .filter((item) => item.date >= start && item.date < end)
    .sort((a, b) => a.date.getTime() - b.date.getTime())

  const open = () => rows.filter((row) => row.sessionId && !row.doneAt)
  const credit = (row: WeekRow, fits: (date: Date) => boolean) => {
    const index = waiting.findIndex((item) => item.sessionId === row.sessionId && fits(item.date))
    if (index >= 0) row.doneAt = waiting.splice(index, 1)[0].date
  }
  // D'abord les séances faites le jour prévu, puis avancées à la veille, puis les autres de la semaine.
  for (const row of open()) credit(row, (date) => sameDay(date, row.date))
  for (const row of open()) {
    const early = doneDayBefore(row, rows, performed, sessions)
    if (!early) continue
    row.doneAt = early
    credit(row, (date) => sameDay(date, early))
  }
  for (const row of open()) credit(row, () => true)
  const extra = waiting.map((item) => ({ date: item.date, text: item.label, sessionId: item.sessionId, doneAt: item.date }))
  return [...rows, ...extra].sort((a, b) => a.date.getTime() - b.date.getTime())
}

/** Séance à ouvrir : celle du jour, sinon la prochaine du planning, sinon celle qui suit la dernière faite. */
export function suggestSession(
  schedule: Schedule,
  sessions: SessionRef[],
  performed: PerformedSession[],
  now: Date,
): Suggestion | null {
  if (sessions.length === 0) return null
  const open = (currentWeek(schedule, sessions, performed, now) ?? []).filter((row) => row.sessionId && !row.doneAt)
  const today = open.find((row) => sameDay(row.date, now))
  if (today?.sessionId) return { sessionId: today.sessionId, kind: 'today', date: today.date }

  const nextWeek = (currentWeek(schedule, sessions, performed, addDays(now, 7)) ?? []).filter((row) => row.sessionId && !row.doneAt)
  const next = [...open.filter((row) => row.date > now), ...nextWeek][0]
  if (next?.sessionId) return { sessionId: next.sessionId, kind: 'next', date: next.date }

  const last = [...performed]
    .sort((a, b) => Date.parse(b.performedAt) - Date.parse(a.performedAt))
    .map((item) => sessionOf(item, sessions))
    .find(Boolean)
  if (!last) return { sessionId: sessions[0].id, kind: 'start', date: null }
  return { sessionId: sessions[(sessions.indexOf(last) + 1) % sessions.length].id, kind: 'next', date: null }
}

/** Réunit les séances connues du serveur et celles de cet appareil, sans compter deux fois la même. */
export function mergePerformed(...lists: PerformedSession[][]): PerformedSession[] {
  // Le serveur garde l'heure à la seconde près.
  const key = (item: PerformedSession) => Math.floor(Date.parse(item.performedAt) / 1000)
  return [...new Map(lists.flat().map((item) => [key(item), item])).values()]
}

const KEPT_SESSIONS = 20

/** Les dernières séances, la plus récente d'abord, comme les envoie le serveur. */
export function latestPerformed(...lists: PerformedSession[][]): PerformedSession[] {
  return mergePerformed(...lists)
    .sort((a, b) => Date.parse(b.performedAt) - Date.parse(a.performedAt))
    .slice(0, KEPT_SESSIONS)
}
