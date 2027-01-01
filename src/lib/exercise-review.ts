import { COACH_ONLY_NOTES, EXERCISE_CATALOG, PREVIOUS_VALUES } from './exercise-catalog.ts'
import { hasExercise, type LibraryExercise } from './library.ts'

export type ExerciseField = keyof LibraryExercise

export interface ExerciseFix {
  /** Position dans la bibliothèque. */
  index: number
  name: string
  changes: { field: ExerciseField; before: string; after: string }[]
}

function previousName(exercise: LibraryExercise): string {
  return PREVIOUS_VALUES[exercise.name]?.name ?? exercise.name
}

function catalogEntry(name: string): LibraryExercise | undefined {
  return EXERCISE_CATALOG.find((entry) => hasExercise([entry], name) || hasExercise([{ ...entry, name: previousName(entry) }], name))
}

/** Exercices du catalogue absents de la bibliothèque, sous leur nom actuel ou l'ancien. */
export function missingExercises(library: LibraryExercise[]): LibraryExercise[] {
  return EXERCISE_CATALOG.filter((entry) => !hasExercise(library, entry.name) && !hasExercise(library, previousName(entry)))
}

/** Corrections proposées. Une case que le coach a modifiée lui-même n'est jamais concernée. */
export function exerciseFixes(library: LibraryExercise[]): ExerciseFix[] {
  return library.flatMap((exercise, index) => {
    const entry = catalogEntry(exercise.name)
    if (!entry) return []
    const previous: Partial<LibraryExercise> = PREVIOUS_VALUES[entry.name] ?? {}
    const changes = (Object.keys(previous) as ExerciseField[])
      .filter((field) => String(exercise[field] ?? '').trim() === previous[field])
      // Ne pas créer un doublon si le nouveau nom est déjà pris.
      .filter((field) => field !== 'name' || !hasExercise(library, entry.name))
      .map((field) => ({ field, before: exercise[field] ?? '', after: entry[field] ?? '' }))
    if (exercise.note?.trim() === COACH_ONLY_NOTES[entry.name]) {
      changes.push({ field: 'note', before: exercise.note, after: entry.note })
    }
    if (!exercise.equipment?.trim()) changes.push({ field: 'equipment', before: '', after: entry.equipment ?? '' })
    return changes.length > 0 ? [{ index, name: exercise.name, changes }] : []
  })
}

export function applyFixes(library: LibraryExercise[], fixes: ExerciseFix[]): LibraryExercise[] {
  return library.map((exercise, index) =>
    fixes
      .filter((fix) => fix.index === index)
      .flatMap((fix) => fix.changes)
      .reduce((fixed, { field, after }) => ({ ...fixed, [field]: after }), exercise),
  )
}

/** Exercices propres au coach, que le catalogue ne connaît pas et n'a donc pas pu vérifier. */
export function unknownExercises(library: LibraryExercise[]): LibraryExercise[] {
  return library.filter((exercise) => (exercise.name ?? '').trim() !== '' && !catalogEntry(exercise.name))
}
