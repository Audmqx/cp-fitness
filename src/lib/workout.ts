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

export type SetSlot = { load: string; reps: string; note: string } | null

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
