import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildWorkoutPages, countDoneSets, parseNumber, setKey, summarizeSets, unsavedSets } from '../src/lib/workout.ts'

const row = (exercise: string, sets: string, reps: string) => ({
  exercise,
  sets,
  reps,
  rir: '',
  rest: '',
  load: '',
  note: '',
  videoUrl: '',
})
const done = (load: string, reps: string) => ({ load, reps, note: '' })

const pages = buildWorkoutPages({
  id: 'A',
  label: 'Haut du corps',
  subtitle: '',
  blocks: [
    { title: 'Force', isText: false, rows: [row('Développé couché', '2', '8')] },
    { title: 'Gainage', isText: false, rows: [row('Planche', '3', '30 sec')] },
    { title: 'Finition', isText: false, rows: [row('Développé couché', '1', '12')] },
  ],
})

test('lit les charges avec une virgule ou un point', () => {
  assert.equal(parseNumber('22,5'), 22.5)
  assert.equal(parseNumber(' 22.5 '), 22.5)
  assert.equal(parseNumber(''), null)
})

test("garde toutes les séries d'un exercice présent deux fois et compte le total malgré le gainage", () => {
  const result = summarizeSets(pages, {
    'b0-r0-Développé couché': [done('22,5', '10'), done('22,5', '10')],
    'b1-r0-Planche': [done('', '30 sec'), done('', '30 sec'), done('', '30 sec')],
    'b2-r0-Développé couché': [done('40', '12')],
  })

  assert.deepEqual(
    result.sets['Développé couché'].map((set) => set.load),
    ['22,5', '22,5', '40'],
  )
  assert.equal(result.sets['Planche'].length, 3)
  assert.equal(result.totalSets, 6)
  assert.equal(result.totalKg, 930)
})

test('ne donne pas de total quand aucune charge est saisie', () => {
  const result = summarizeSets(pages, { 'b1-r0-Planche': [done('', '30 sec')] })
  assert.equal(result.totalKg, null)
})

test('repère les séries tapées mais pas validées, et les corrections pas enregistrées', () => {
  const bench = 'b0-r0-Développé couché'
  const slots = { [bench]: [done('60', '8')] }
  const drafts = { [setKey(bench, 0)]: done('65', '8'), [setKey(bench, 1)]: done('60', ''), [setKey('b2-r0-Développé couché', 0)]: done('', '') }
  assert.equal(countDoneSets(slots), 1)
  // La 1re série validée a une correction en cours (65 au lieu de 60), la 2e n'est pas validée.
  assert.deepEqual(unsavedSets(pages, slots, drafts), ['Développé couché, série 1', 'Développé couché, série 2'])
  assert.deepEqual(unsavedSets(pages, slots, { [setKey(bench, 0)]: done('60', '8') }), [])
})
