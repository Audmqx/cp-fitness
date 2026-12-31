import type { LibraryData, ProgramExerciseRow } from '@/api/coachApi'

export type LibraryExercise = LibraryData['exercises'][number]

/** Compare sans tenir compte des accents, des majuscules ni des espaces autour. */
export function normalize(text: string | null | undefined): string {
  return (text ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase()
}

function equipmentParts(exercise: LibraryExercise): string[] {
  return (exercise.equipment ?? '').split('+').map((part) => part.trim()).filter(Boolean)
}

/** Matériels présents dans la liste, pour le filtre. */
export function equipmentOptions(exercises: LibraryExercise[]): string[] {
  return [...new Set(exercises.flatMap(equipmentParts))].sort((a, b) => a.localeCompare(b, 'fr'))
}

export function exerciseSummary(exercise: LibraryExercise): string {
  return [
    exercise.muscleGroup,
    exercise.equipment,
    exercise.sets && exercise.reps ? `${exercise.sets} × ${exercise.reps}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Vrai si le nom, le groupe musculaire ou le matériel contient tous les mots cherchés, et si le matériel choisi est utilisé. */
export function matchesExercise(exercise: LibraryExercise, query: string, equipment = ''): boolean {
  const text = normalize(`${exercise.name} ${exercise.muscleGroup} ${exercise.equipment ?? ''}`)
  const words = normalize(query).split(/\s+/).filter(Boolean)
  return words.every((word) => text.includes(word)) && (equipment === '' || equipmentParts(exercise).includes(equipment))
}

/** Exercices nommés qui correspondent à la recherche, par ordre alphabétique. */
export function searchExercises(exercises: LibraryExercise[], query: string, equipment = ''): LibraryExercise[] {
  return exercises
    .filter((exercise) => normalize(exercise.name) !== '' && matchesExercise(exercise, query, equipment))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}

export function hasExercise(exercises: LibraryExercise[], name: string): boolean {
  return exercises.some((exercise) => normalize(exercise.name) === normalize(name))
}

/** La charge reste vide : elle dépend du client. */
export function rowFromLibrary(exercise: LibraryExercise): ProgramExerciseRow {
  return {
    exercise: exercise.name.trim(),
    sets: exercise.sets ?? '',
    reps: exercise.reps ?? '',
    rir: exercise.rir ?? '',
    rest: exercise.rest ?? '',
    load: '',
    note: exercise.note ?? '',
    videoUrl: exercise.videoUrl ?? '',
  }
}

/** La charge et la note sont propres au client : elles ne sont pas copiées dans la bibliothèque. */
export function libraryFromRow(row: ProgramExerciseRow): LibraryExercise {
  return {
    name: row.exercise.trim(),
    muscleGroup: '',
    equipment: '',
    sets: row.sets,
    reps: row.reps,
    rir: row.rir,
    rest: row.rest,
    note: '',
    videoUrl: row.videoUrl,
  }
}

/** Ajoute des exercices à un bloc en remplaçant ses lignes encore entièrement vides. */
export function addRows(rows: ProgramExerciseRow[], added: ProgramExerciseRow[]): ProgramExerciseRow[] {
  const filled = rows.filter((row) => Object.values(row).some((value) => (value ?? '').trim() !== ''))
  return [...filled, ...added]
}
