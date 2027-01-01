import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COACH_ONLY_NOTES, EXERCISE_CATALOG, PREVIOUS_VALUES } from '../src/lib/exercise-catalog.ts'
import { applyFixes, exerciseFixes, missingExercises, unknownExercises } from '../src/lib/exercise-review.ts'
import { equipmentOptions, hasExercise, searchExercises, type LibraryExercise } from '../src/lib/library.ts'

/** Bibliothèque de départ de l'ancien outil, sans le champ matériel. */
const oldLibrary: LibraryExercise[] = Object.entries(PREVIOUS_VALUES).map(([name, previous]) => {
  const { equipment: _, ...entry } = EXERCISE_CATALOG.find((item) => item.name === name)!
  return { ...entry, ...previous }
})

test('le catalogue est complet et sans doublon', () => {
  for (const [index, entry] of EXERCISE_CATALOG.entries()) {
    assert.equal(hasExercise(EXERCISE_CATALOG.slice(index + 1), entry.name), false, entry.name)
    assert.ok(entry.name && entry.muscleGroup && entry.equipment && entry.sets && entry.reps && entry.note, entry.name)
    assert.match(entry.sets, /^\d+$/, entry.name)
    // « 30 s » doit rester lisible par le chronomètre de la séance.
    if (/\d\s*(s|min)\b/.test(entry.reps)) assert.match(entry.reps, /^\d+ (s|min)\b/, entry.name)
    if (entry.rest) assert.match(entry.rest, /^\d+ s$/, entry.name)
  }
  for (const name of Object.keys(PREVIOUS_VALUES)) assert.ok(hasExercise(EXERCISE_CATALOG, name), name)
})

test('corrige toute la bibliothèque de départ, sans rien reproposer ensuite', () => {
  const fixed = applyFixes(oldLibrary, exerciseFixes(oldLibrary))
  assert.equal(hasExercise(fixed, 'Tirage vertical poitrine'), true)
  assert.equal(hasExercise(fixed, 'Tirage nuque câble'), false)
  assert.deepEqual(exerciseFixes(fixed), [])
  assert.equal(missingExercises(oldLibrary).length, EXERCISE_CATALOG.length - oldLibrary.length)
})

test("reconnaît les fiches telles que l'ancien outil les enregistrait", () => {
  const rest = { equipment: '', videoUrl: '' }
  const library = [
    { ...rest, name: 'Tirage nuque câble', muscleGroup: 'Dos', sets: '3', reps: '10–12', rir: '2', rest: '75 s', note: 'Grip large, coudes vers le bas' },
    { ...rest, name: 'HIIT vélo / rameur', muscleGroup: 'Cardio HIIT', sets: '6 rds', reps: '30 s effort', rir: '', rest: '90 s', note: 'Effort maximal' },
  ]
  const [pulldown, hiit] = applyFixes(library, exerciseFixes(library))
  assert.equal(pulldown.name, 'Tirage vertical poitrine')
  assert.equal(pulldown.sets, '3')
  assert.equal(hiit.sets, '6')
  assert.doesNotMatch(hiit.note, /maximal/)
})

test('ne touche jamais une case modifiée par le coach', () => {
  const mine = oldLibrary.map((item) => ({ ...item, note: 'Ma consigne', equipment: 'Mon matériel' }))
  const fixed = applyFixes(mine, exerciseFixes(mine))
  assert.ok(fixed.every((item) => item.note === 'Ma consigne' && item.equipment === 'Mon matériel'))
})

test("ne renomme pas un exercice si le nouveau nom existe déjà", () => {
  const library = [{ ...oldLibrary[0], name: 'Tirage nuque câble' }, { ...oldLibrary[0], name: 'Tirage vertical poitrine' }]
  assert.equal(exerciseFixes(library).some((fix) => fix.changes.some((change) => change.field === 'name')), false)
})

test('signale les exercices propres au coach', () => {
  const own = { ...oldLibrary[0], name: 'Mon exercice' }
  assert.deepEqual(unknownExercises([...oldLibrary, own]), [own])
})

test('filtre par matériel', () => {
  assert.ok(equipmentOptions(EXERCISE_CATALOG).includes('Banc'))
  const names = searchExercises(EXERCISE_CATALOG, 'developpe', 'Haltères').map((item) => item.name)
  assert.ok(names.includes('Développé couché haltères'))
  assert.equal(names.includes('Développé couché barre'), false)
})

test('réécrit pour le client les notes qui parlaient au coach, même déjà enregistrées', () => {
  for (const entry of EXERCISE_CATALOG) assert.doesNotMatch(entry.note, /questionnaire|chez une personne/i, entry.name)
  for (const [name, note] of Object.entries(COACH_ONLY_NOTES)) {
    const library = [{ ...EXERCISE_CATALOG.find((entry) => entry.name === name)!, note }]
    const fixed = applyFixes(library, exerciseFixes(library))
    assert.doesNotMatch(fixed[0].note, /questionnaire|chez une personne/i)
    assert.deepEqual(exerciseFixes(fixed), [])
  }
})
