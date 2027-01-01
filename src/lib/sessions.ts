import type { ProgramData, ProgramSession } from '@/api/coachApi'
import { linkedSession } from './today.ts'

/** Le serveur renvoie null pour un texte vidé : les écrans attendent du texte. */
export function withTexts(sessions: ProgramSession[] | null | undefined): ProgramSession[] {
  const texts = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).map(([key, value]) => [key, value ?? ''])) as T
  return (sessions ?? []).map((session) => ({
    ...texts(session),
    blocks: (session.blocks ?? []).map((block) => ({
      ...block,
      title: block.title ?? '',
      ...(block.rows ? { rows: block.rows.map(texts) } : {}),
      ...(block.lines ? { lines: block.lines.map((line) => line ?? '') } : {}),
    })),
  }))
}

/** Ce qui fait un programme, sans rien de personnel : commun aux clients et aux modèles. */
export type PlanData = Pick<ProgramData, 'sessions' | 'phases' | 'weeklySchedule'>

type Schedule = ProgramData['weeklySchedule']

/** Identifiant jamais réutilisé : une séance faite reste reliée à la bonne séance, même après une suppression. */
export function newSessionId(): string {
  return `s-${crypto.randomUUID().slice(0, 13)}`
}

/** « Séance A », « Séance B »… : la première lettre libre parmi les noms. */
export function nextSessionLabel(sessions: ProgramSession[]): string {
  const used = new Set(sessions.map((session) => session.label))
  for (let i = 0; i < 26; i++) {
    const label = `Séance ${String.fromCharCode(65 + i)}`
    if (!used.has(label)) return label
  }
  let number = sessions.length + 1
  while (used.has(`Séance ${number}`)) number++
  return `Séance ${number}`
}

function uniqueLabel(label: string, sessions: ProgramSession[]): string {
  const used = new Set(sessions.map((session) => session.label))
  if (!label || !used.has(label)) return label
  let copy = `${label} (copie)`
  for (let number = 2; used.has(copy); number++) copy = `${label} (copie ${number})`
  return copy
}

/**
 * Ajoute des copies indépendantes de séances à la suite d'un programme.
 * Sans `keepPersonal`, les charges et les notes d'exercice, propres à un client, sont vidées.
 */
export function appendSessions(
  sessions: ProgramSession[],
  added: ProgramSession[],
  { keepPersonal }: { keepPersonal: boolean },
): ProgramSession[] {
  const result = [...sessions]
  for (const session of added) {
    const copy = structuredClone(session)
    copy.id = newSessionId()
    copy.label = uniqueLabel(copy.label, result)
    if (!keepPersonal) {
      for (const block of copy.blocks) {
        block.rows = block.rows?.map((row) => ({ ...row, load: '', note: '' }))
      }
    }
    result.push(copy)
  }
  return result
}

/** Planning recopié avec ses séances : chaque jour désigne la copie, pas la séance d'origine. */
export function copySchedule(schedule: Schedule, added: ProgramSession[], result: ProgramSession[]): Schedule {
  const copies = result.slice(result.length - added.length)
  return schedule.map(({ sessionId, ...item }) => {
    const source = linkedSession({ ...item, sessionId }, added)
    const index = source ? added.indexOf(source) : -1
    if (index < 0) return item
    const description = (item.description ?? '').trim() === (added[index].label ?? '').trim() ? copies[index].label : item.description
    return { ...item, description, sessionId: copies[index].id }
  })
}

/** Renomme une séance, et les jours du planning qui la désignent. */
export function renameSession({ sessions, weeklySchedule }: PlanData, id: string, label: string): Pick<PlanData, 'sessions' | 'weeklySchedule'> {
  const old = sessions.find((session) => session.id === id)?.label ?? ''
  return {
    sessions: sessions.map((session) => (session.id === id ? { ...session, label } : session)),
    weeklySchedule: weeklySchedule.map((item) => {
      if (linkedSession(item, sessions)?.id !== id) return item
      const named = (item.description ?? '').trim() === old.trim()
      return { ...item, sessionId: id, description: named ? label : item.description }
    }),
  }
}

/** Jours du planning qui prévoient cette séance. */
export function plannedDays({ sessions, weeklySchedule }: PlanData, id: string): string[] {
  return weeklySchedule.filter((item) => linkedSession(item, sessions)?.id === id).map((item) => (item.day ?? '').trim().toLowerCase())
}

/** Retire une séance ; les jours qui la prévoyaient gardent leur texte, sans désigner une séance disparue. */
export function removeSession({ sessions, weeklySchedule }: PlanData, id: string): Pick<PlanData, 'sessions' | 'weeklySchedule'> {
  return {
    sessions: sessions.filter((session) => session.id !== id),
    weeklySchedule: weeklySchedule.map(({ sessionId, ...item }) => (sessionId && sessionId !== id ? { ...item, sessionId } : item)),
  }
}

export function hasContent(session: ProgramSession): boolean {
  return session.blocks.some(blockHasContent)
}

export function blockHasContent(block: ProgramSession['blocks'][number]): boolean {
  const texts = block.isText ? (block.lines ?? []) : (block.rows ?? []).flatMap((row) => Object.values(row))
  return texts.some((text) => String(text ?? '').trim() !== '')
}
