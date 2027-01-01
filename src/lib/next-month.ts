import type { ProgramExerciseRow, ProgramSession, WorkoutLog } from '@/api/coachApi'
import { normalize } from './library.ts'
import type { Message } from './messages.ts'
import { exerciseCode } from './templates.ts'
import { formatLoad, formatSet, plannedKilos, repsRange } from './workout.ts'

type Kind = 'load' | 'reps' | 'lighter' | 'keep' | 'replace'

export interface Proposal {
  key: string
  sessionId: string
  sessionLabel: string
  blockIndex: number
  rowIndex: number
  exercise: string
  planned: string
  before: { load: string; reps: string }
  /** Séries des deux dernières fois, la plus récente d'abord. */
  done: string[]
  kind: Kind
  reason: string
  /** Seulement ce qui change. */
  change: Partial<Pick<ProgramExerciseRow, 'load' | 'reps'>> | null
}

const DAY_MS = 24 * 60 * 60 * 1000
const PAIN_DAYS = 28
const BREAK_DAYS = 14
const LONG_BREAK_DAYS = 28
const MAX_REPS = 20
const MAX_RISE = 0.1

const number = (text: string | null | undefined): number | null => {
  const match = /^\d+(?:[.,]\d+)?$/.exec((text ?? '').trim())
  return match ? Number(match[0].replace(',', '.')) : null
}
const kilos = (value: number) => String(value).replace('.', ',')

/** Nom sans son repère de superset : « A1 Squat » et « B1 Squat » sont le même exercice. */
const nameOf = (exercise: string | null | undefined) => normalize(exerciseCode(exercise ?? '').name)

/** Hausse la plus petite qu'on trouve en salle, ou `null` si elle dépasse 10 % de la charge. */
function nextLoad(load: number): number | null {
  const step = [2.5, 1, 0.5].find((value) => load > 0 && value / load <= MAX_RISE && (value !== 2.5 || load >= 40))
  return step ? load + step : null
}

function raisedReps(reps: string, { low, high }: { low: number; high: number }): string | null {
  if (high + 2 > MAX_REPS) return null
  let index = 0
  return reps.replace(/\d+/g, (text) => (index++ < (low === high ? 1 : 2) ? String(Number(text) + 2) : text))
}

export interface NextMonthInput {
  sessions: ProgramSession[]
  logs: WorkoutLog[]
  /** Gênes et points de la semaine envoyés par le client. */
  messages: Pick<Message, 'kind' | 'exercise' | 'data' | 'createdAt'>[]
  healthAllowed: boolean
  now: Date
}

interface Signals {
  any: boolean
  /** Textes où le client a pu nommer l'exercice : « genou droit (Squat gobelet) ». */
  texts: string[]
  tired: boolean
}

/** Gênes depuis quatre semaines et fatigue depuis deux, en séance ou par message. Rien sans accord santé en cours. */
function signals({ logs, messages, healthAllowed, now }: NextMonthInput): Signals {
  if (!healthAllowed) return { any: false, texts: [], tired: false }
  const within = (date: string, days: number) => now.getTime() - Date.parse(date) <= days * DAY_MS
  const sore = logs.filter((log) => log.painPresent && within(log.performedAt, PAIN_DAYS))
  const told = messages.filter((message) => within(message.createdAt, PAIN_DAYS) && (message.kind === 'discomfort' || (message.kind === 'checkin' && message.data?.pain)))
  return {
    any: sore.length + told.length > 0,
    texts: [...sore.map((log) => log.painZone), ...told.flatMap((message) => [message.exercise, message.data?.zone])].map((text) => normalize(text ?? '')).filter(Boolean),
    tired: messages.some((message) => message.kind === 'checkin' && within(message.createdAt, BREAK_DAYS) && (message.data?.difficulty === 'hard' || message.data?.energy === 1)),
  }
}

const sameText = (a: string | null | undefined, b: string | null | undefined) => normalize(a ?? '') === normalize(b ?? '')

/**
 * Propose une suite pour chaque exercice, à partir des deux dernières fois où il a été fait. Repères prudents, pas
 * des règles scientifiques : au moindre doute (gêne, réponse manquante, chiffre illisible, programme modifié depuis),
 * rien n'augmente. Le coach choisit ligne par ligne.
 */
export function nextMonthProposals(input: NextMonthInput): Proposal[] {
  const { sessions, healthAllowed, now } = input
  const logs = [...input.logs].sort((a, b) => Date.parse(b.performedAt) - Date.parse(a.performedAt))
  const signal = signals(input)

  return sessions.flatMap((session) => {
    const names = session.blocks.flatMap((block) => (block.isText ? [] : (block.rows ?? []).map((row) => nameOf(row.exercise))))
    const ofSession = logs.filter((log) => (log.sessionId ? log.sessionId === session.id : sameText(log.sessionLabel, session.label)))

    return session.blocks.flatMap((block, blockIndex) =>
      (block.isText ? [] : (block.rows ?? [])).flatMap((row, rowIndex): Proposal[] => {
        const name = nameOf(row.exercise)
        if (name === '') return []
        const last = ofSession
          .flatMap((log) => {
            const sets = Object.entries(log.sets).find(([exercise, done]) => nameOf(exercise) === name && done.length > 0)?.[1]
            return sets ? [{ log, sets }] : []
          })
          .slice(0, 2)
        const base = {
          key: `${session.id}-${blockIndex}-${rowIndex}`,
          sessionId: session.id,
          sessionLabel: session.label,
          blockIndex,
          rowIndex,
          exercise: row.exercise,
          planned: [[row.sets, row.reps].filter(Boolean).join(' × '), formatLoad(row.load)].filter(Boolean).join(', '),
          before: { load: plannedKilos(row.load), reps: row.reps ?? '' },
          done: last.map(({ sets }) => sets.map(formatSet).join(', ')),
        }
        const say = (kind: Kind, reason: string, change: Proposal['change'] = null) => [{ ...base, kind, reason, change }]
        const keep = (reason: string) => say('keep', reason)

        if (signal.texts.some((text) => text.includes(name))) return say('replace', 'Gêne signalée pendant cet exercice ou ce superset : voyez avec votre client, puis remplacez ou retirez si besoin.')
        if (last.length === 0) return keep('Pas encore fait.')
        if (names.filter((other) => other === name).length > 1) return keep('Présent deux fois dans la séance : à régler vous-même.')
        // Le client a suivi un autre objectif ce jour-là : le comparer à celui d'aujourd'hui donnerait un faux conseil.
        const changed = last.some(({ log }) => {
          const then = log.planned?.find((item) => nameOf(item.exercise) === name)
          return then && !(sameText(then.sets, row.sets) && sameText(then.reps, row.reps) && sameText(then.load, row.load))
        })
        if (changed) return keep('Programme modifié depuis : attendez deux séances avec ces nouveaux chiffres.')

        const range = repsRange(row.reps ?? '')
        const planned = number(plannedKilos(row.load))
        const noLoad = !(row.load ?? '').trim()
        const loads = last.map(({ sets }) => sets.map((set) => ((set.load ?? '').trim() ? number(plannedKilos(set.load)) : 0)))
        const bodyweight = noLoad && loads.flat().every((load) => load === 0)
        const reps = last.map(({ sets }) => sets.map((set) => number(set.reps)))
        if (/\bassiste/.test(name)) return keep('Exercice assisté : plus de charge le rend plus facile, à régler vous-même.')
        if (noLoad && !bodyweight) return keep('Pas de charge prévue : à fixer vous-même.')
        if (!range || range.low > range.high || reps.flat().includes(null) || loads.flat().includes(null) || (!bodyweight && !planned)) return keep('Chiffres à lire vous-même.')

        const count = (index: number, fits: (reps: number) => boolean) => (reps[index] as number[]).filter(fits).length
        const lifted = Math.min(...(loads.flat() as number[]))
        // Toujours sous la charge prévue, même si le client a pris plus lourd.
        const lighten = (reason: string, part = 0.9) => {
          const lighter = bodyweight ? 0 : Math.floor(Math.min(planned as number, lifted || Infinity) * part * 2) / 2
          return lighter > 0 ? say('lighter', reason, { load: kilos(lighter) }) : say('lighter', `${reason} Prévoyez moins de répétitions, une série de moins ou une version plus facile.`)
        }

        const away = now.getTime() - Date.parse(last[0].log.performedAt)
        if (away > LONG_BREAK_DAYS * DAY_MS) return lighten('Long arrêt sur cet exercice : reprendre nettement plus léger, avec moins de séries.', 0.8)
        if (away > BREAK_DAYS * DAY_MS) return lighten('Pas fait depuis plus de deux semaines : reprendre plus léger.')

        const missed = last.length === 2 && last.every((_, index) => count(index, (done) => done < range.low) * 2 > reps[index].length)
        if (missed && !bodyweight && (loads[0] as number[]).some((load) => load > (planned as number))) return keep('Plus lourd que prévu et répétitions manquées : revenir à la charge prévue.')
        if (missed) return lighten('Moins de répétitions que prévu deux fois de suite.')
        if (!healthAllowed) return keep('Pas d’accord santé en cours : rien n’augmente.')
        if (signal.any) return keep('Gêne signalée récemment : rien n’augmente.')
        if (signal.tired) return keep('Fatigue ou séances trop dures signalées : rien n’augmente.')
        if (last.some(({ log }) => log.painPresent === null)) return keep('Douleur non connue : rien n’augmente.')
        if (last.length < 2) return keep('Fait une seule fois : trop tôt pour changer.')
        if (last.some(({ log }) => !log.rating)) return keep('Ressenti non donné sur une des deux séances.')
        if (last.some(({ log }) => log.rating === 1)) return keep('Une des deux séances a été jugée difficile.')
        if (Date.parse(last[0].log.performedAt) - Date.parse(last[1].log.performedAt) > BREAK_DAYS * DAY_MS) return keep('Les deux dernières fois sont trop éloignées.')

        const wantedSets = number(row.sets)
        const full = last.every(
          ({ sets }, index) => wantedSets !== null && sets.length >= wantedSets && count(index, (done) => done < range.high) === 0 && (bodyweight || (loads[index] as number[]).every((load) => load >= (planned as number))),
        )
        if (!full) return keep('Le haut de la fourchette n’est pas encore tenu deux fois.')
        // Séance d'une ancienne version, sans l'objectif du jour : la charge a pu être baissée exprès depuis.
        if (!bodyweight && lifted > (planned as number) && last.some(({ log }) => !log.planned?.length)) return keep('Fait plus lourd que prévu : à régler vous-même.')
        const load = bodyweight ? null : nextLoad(lifted)
        if (load !== null) return say('load', 'Objectif tenu deux fois de suite.', { load: kilos(load) })
        const more = raisedReps(row.reps, range)
        return more ? say('reps', 'Objectif tenu deux fois de suite.', { reps: more }) : keep('Objectif tenu : envisagez une variante plus difficile.')
      }),
    )
  })
}

/** « 20 → 21 kg » ou « 8-10 → 10-12 ». */
export function changeText({ before, change }: Pick<Proposal, 'before' | 'change'>): string {
  return change?.load !== undefined ? `${before.load} → ${change.load} kg` : `${before.reps} → ${change?.reps ?? ''}`
}

/** Applique les lignes acceptées ; les autres ne bougent pas. */
export function applyProposals(sessions: ProgramSession[], accepted: Proposal[]): ProgramSession[] {
  return sessions.map((session) => ({
    ...session,
    blocks: session.blocks.map((block, blockIndex) => ({
      ...block,
      ...(block.rows
        ? {
            rows: block.rows.map((row, rowIndex) => {
              const found = accepted.find((item) => item.sessionId === session.id && item.blockIndex === blockIndex && item.rowIndex === rowIndex && item.exercise === row.exercise)
              return found?.change ? { ...row, ...found.change } : row
            }),
          }
        : {}),
    })),
  }))
}

export interface WeekSummary {
  monday: Date
  done: number
  ratings: number[]
  pain: string[]
  energy: number | null
}

/** Ce que les séances et les points de la semaine disent déjà, semaine par semaine, la plus récente d'abord. */
export function weekSummaries(logs: WorkoutLog[], messages: NextMonthInput['messages'], now: Date, count = 8): WeekSummary[] {
  const first = [...logs.map((log) => log.performedAt), ...messages.map((message) => message.createdAt)].map(Date.parse).sort((a, b) => a - b)[0]
  if (first === undefined) return []
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  return Array.from({ length: count }, (_, index) => {
    const monday = new Date(start.getFullYear(), start.getMonth(), start.getDate() - index * 7)
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() - index * 7 + 7)
    const inside = (date: string) => Date.parse(date) >= monday.getTime() && Date.parse(date) < end.getTime()
    const week = logs.filter((log) => inside(log.performedAt))
    const told = messages.filter((message) => inside(message.createdAt))
    const sore = [
      ...week.filter((log) => log.painPresent).map((log) => log.painZone),
      ...told.filter((message) => message.kind === 'discomfort' || message.data?.pain).map((message) => message.data?.zone),
    ]
    return {
      monday,
      end,
      done: week.length,
      ratings: week.flatMap((log) => (log.rating ? [log.rating] : [])),
      pain: [...new Set(sore.map((zone) => (zone ?? '').trim() || 'zone non précisée'))],
      energy: told.find((message) => message.kind === 'checkin' && message.data?.energy)?.data?.energy ?? null,
    }
  })
    .filter((week) => week.end.getTime() > first)
    .map(({ end: _, ...week }) => week)
}
