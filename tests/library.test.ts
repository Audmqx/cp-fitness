import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addRows, hasExercise, libraryFromRow, rowFromLibrary, searchExercises } from '../src/lib/library.ts'

const exercise = (name: string, muscleGroup: string) => ({
  name,
  muscleGroup,
  sets: '4',
  reps: '8',
  rir: '2',
  rest: '2 min',
  note: 'Omoplates serrées',
  videoUrl: 'https://youtu.be/abc',
})
const library = [exercise('Squat', 'Jambes'), exercise('Développé couché', 'Pectoraux'), exercise('', 'Dos')]

test('cherche par nom ou groupe musculaire, sans accents ni majuscules', () => {
  assert.deepEqual(
    searchExercises(library, '').map((item) => item.name),
    ['Développé couché', 'Squat'],
  )
  assert.equal(searchExercises(library, 'DEVELOPPE')[0].name, 'Développé couché')
  assert.equal(searchExercises(library, 'jambes')[0].name, 'Squat')
  assert.equal(searchExercises(library, 'tirage').length, 0)
})

test('reconnaît un exercice déjà présent', () => {
  assert.equal(hasExercise(library, ' developpe couche '), true)
  assert.equal(hasExercise(library, 'Tirage'), false)
})

test('remplit la ligne sauf la charge, propre au client', () => {
  const row = rowFromLibrary(library[1])
  assert.equal(row.exercise, 'Développé couché')
  assert.equal(row.rest, '2 min')
  assert.equal(row.videoUrl, 'https://youtu.be/abc')
  assert.equal(row.load, '')
})

test('ne copie jamais la charge ni la note du client dans la bibliothèque', () => {
  const saved = libraryFromRow({ ...rowFromLibrary(library[0]), load: '100', note: 'Attention au genou' })
  assert.equal(saved.name, 'Squat')
  assert.equal(saved.note, '')
  assert.equal('load' in saved, false)
})

test('remplace les lignes vides sans toucher aux autres', () => {
  const empty = { exercise: '', sets: '', reps: '', rir: '', rest: '', load: '', note: '', videoUrl: '' }
  const squat = rowFromLibrary(library[0])
  const bench = rowFromLibrary(library[1])
  assert.deepEqual(addRows([squat, empty], [bench]), [squat, bench])
})
