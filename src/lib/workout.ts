import type { ProgramBlock, ProgramExerciseRow, ProgramSession } from '@/api/coachApi'

export function parseDurationSeconds(text: string): number | null {
  const trimmed = text.trim().toLowerCase()
  const minMatch = /^(\d+(?:[.,]\d+)?)\s*min/.exec(trimmed)
  if (minMatch) return Math.round(parseFloat(minMatch[1].replace(',', '.')) * 60)
  const secMatch = /^(\d+(?:[.,]\d+)?)\s*(sec|s)\b/.exec(trimmed)
  if (secMatch) return Math.round(parseFloat(secMatch[1].replace(',', '.')))
  return null
}

export function parseRestSeconds(text: string): number {
  const parsed = parseDurationSeconds(text)
  return parsed ?? 0
}

export function isTimedRow(row: ProgramExerciseRow): boolean {
  return parseDurationSeconds(row.reps) !== null
}

export function rowSetCount(row: ProgramExerciseRow): number {
  const parsed = parseInt(row.sets, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

export interface ExerciseItem {
  blockTitle: string
  row: ProgramExerciseRow
  rowKey: string
}

export interface ExercisePage {
  type: 'exercise'
  items: ExerciseItem[]
}

export interface TextPage {
  type: 'text'
  blockTitle: string
  lines: string[]
  blockKey: string
}

export type WorkoutPage = ExercisePage | TextPage

/** Détecte un code superset (A1, A2...) en début de nom d'exercice — cf. JJ_superLetter legacy. */
export function superLetter(name: string): string | null {
  const match = /^([A-Za-z])(\d+)\b/.exec(String(name ?? '').trim())
  return match ? match[1].toUpperCase() : null
}

export function buildWorkoutPages(session: ProgramSession): WorkoutPage[] {
  const pages: WorkoutPage[] = []
  let currentGroup: ExercisePage | null = null
  let currentLetter: string | null = null
  session.blocks.forEach((block: ProgramBlock, blockIndex) => {
    if (block.isText) {
      currentGroup = null
      currentLetter = null
      pages.push({
        type: 'text',
        blockTitle: block.title,
        lines: block.lines ?? [],
        blockKey: `b${blockIndex}`,
      })
      return
    }
    ;(block.rows ?? []).forEach((row, rowIndex) => {
      const letter = superLetter(row.exercise)
      const item: ExerciseItem = {
        blockTitle: block.title,
        row,
        rowKey: `b${blockIndex}-r${rowIndex}-${row.exercise}`,
      }
      if (letter && currentGroup && letter === currentLetter) {
        currentGroup.items.push(item)
      } else {
        currentGroup = { type: 'exercise', items: [item] }
        pages.push(currentGroup)
        currentLetter = letter
      }
    })
  })
  return pages
}

export function countTotalSets(session: ProgramSession): number {
  let total = 0
  session.blocks.forEach((block) => {
    if (block.isText) return
    ;(block.rows ?? []).forEach((row) => {
      total += rowSetCount(row)
    })
  })
  return total
}

export interface SetDraft {
  load: string
  reps: string
  note: string
}

export type SetSlot = SetDraft | null

export const EMPTY_DRAFT: SetDraft = { load: '', reps: '', note: '' }

export function setKey(rowKey: string, slotIndex: number): string {
  return `${rowKey}#${slotIndex}`
}

export function countDoneSets(slots: Record<string, SetSlot[]>): number {
  return Object.values(slots).reduce((sum, rowSlots) => sum + rowSlots.filter(Boolean).length, 0)
}

export function sameSet(a: SetDraft, b: SetDraft): boolean {
  return a.load === b.load && a.reps === b.reps && a.note === b.note
}

/** Séries tapées ou modifiées mais pas validées : ces chiffres ne seraient pas envoyés au coach. */
export function unsavedSets(pages: WorkoutPage[], slots: Record<string, SetSlot[]>, drafts: Record<string, SetDraft>): string[] {
  const unsaved: string[] = []
  for (const page of pages) {
    if (page.type !== 'exercise') continue
    for (const { row, rowKey } of page.items) {
      for (let index = 0; index < rowSetCount(row); index++) {
        const draft = drafts[setKey(rowKey, index)]
        if (!draft) continue
        const done = slots[rowKey]?.[index]
        if (done ? !sameSet(done, draft) : draft.load.trim() || draft.reps.trim()) {
          unsaved.push(`${row.exercise}, série ${index + 1}`)
        }
      }
    }
  }
  return unsaved
}

/** Lit un nombre saisi à la française (« 22,5 ») comme à l'anglaise (« 22.5 »). */
export function parseNumber(text: string): number | null {
  const value = parseFloat(text.trim().replace(',', '.'))
  return Number.isFinite(value) ? value : null
}

/**
 * Regroupe les séries validées par exercice. Un exercice présent plusieurs fois dans la séance garde
 * toutes ses séries. Le total compte les séries avec une charge et vaut `null` s'il n'y en a aucune.
 */
export function summarizeSets(pages: WorkoutPage[], slots: Record<string, SetSlot[]>) {
  const sets: Record<string, NonNullable<SetSlot>[]> = {}
  let totalSets = 0
  let totalKg = 0
  pages.forEach((page) => {
    if (page.type !== 'exercise') return
    page.items.forEach((item) => {
      const done = (slots[item.rowKey] ?? []).filter((slot): slot is NonNullable<SetSlot> => Boolean(slot))
      if (done.length === 0) return
      sets[item.row.exercise] = [...(sets[item.row.exercise] ?? []), ...done]
      totalSets += done.length
      done.forEach((slot) => {
        totalKg += (parseNumber(slot.load) ?? 0) * (parseNumber(slot.reps) ?? 0)
      })
    })
  })
  return { sets, totalSets, totalKg: totalKg > 0 ? Math.round(totalKg * 100) / 100 : null }
}

/** Série enregistrée : le serveur renvoie `null` pour un champ laissé vide. */
export interface LoggedSet {
  load: string | null
  reps: string | null
  note: string | null
}

export interface LastPerformance {
  exercise: string
  performedAt: string
  sets: LoggedSet[]
}

/** Dernière performance connue, y compris dans les séances pas encore envoyées au serveur. */
export function findLastPerformance(
  exercise: string,
  synced: LastPerformance[],
  queued: { performedAt: string; sets: Record<string, LoggedSet[]> }[],
): LastPerformance | null {
  const wanted = exercise.trim().toLowerCase()
  const pending = queued.flatMap((log) =>
    Object.entries(log.sets).map(([name, sets]) => ({ exercise: name, performedAt: log.performedAt, sets })),
  )
  return [...synced, ...pending]
    .filter((item) => item.exercise.trim().toLowerCase() === wanted)
    .reduce<LastPerformance | null>(
      (latest, item) => (!latest || Date.parse(item.performedAt) > Date.parse(latest.performedAt) ? item : latest),
      null,
    )
}

/** Ajoute « kg » à un nombre seul et laisse tel quel un texte comme « 60 kg » ou « poids du corps ». */
export function formatLoad(load: string | null): string {
  const text = (load ?? '').trim()
  return /^\d+(?:[.,]\d+)?$/.test(text) ? `${text} kg` : text
}

export function formatSet(set: LoggedSet): string {
  const load = formatLoad(set.load)
  const reps = (set.reps ?? '').trim()
  if (load) return `${load} × ${reps || '—'}`
  return /^\d+$/.test(reps) ? `${reps} reps` : reps || '—'
}

/** Lien de vidéo utilisable, ou `null`. Seules les adresses web sont acceptées. */
export function videoLink(url: string): string | null {
  const text = url.trim()
  if (!text || /\s/.test(text)) return null
  try {
    const parsed = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`)
    const web = parsed.protocol === 'https:' || parsed.protocol === 'http:'
    return web && parsed.hostname.includes('.') ? parsed.href : null
  } catch {
    return null
  }
}
