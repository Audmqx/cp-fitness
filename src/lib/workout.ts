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
