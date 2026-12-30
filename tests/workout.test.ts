import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildWorkoutPages, countDoneSets, movedRowKeys, parseNumber, sessionEnd, sessionMinutes, setKey, summarizeSets, unsavedSets } from '../src/lib/workout.ts'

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
  assert.deepEqual(unsavedSets(slots, drafts), ['Développé couché, série 1', 'Développé couché, série 2'])
  assert.deepEqual(unsavedSets(slots, { [setKey(bench, 0)]: done('60', '8') }), [])
})

test('signale une note tapée sans charge ni répétitions', () => {
  assert.deepEqual(unsavedSets({}, { 'b1-r0-Planche#2': { load: '', reps: '', note: 'machine occupée' } }), ['Planche, série 3'])
})

test('envoie quand même les séries validées si le coach a déplacé l’exercice', () => {
  const slots = { 'b0-r3-Développé couché': [done('50', '10')], 'b9-r0-Rowing': [done('40', '10')], 'b1-r0-Planche': [done('', '30 sec')] }
  assert.deepEqual(movedRowKeys(pages, slots), ['b0-r3-Développé couché', 'b9-r0-Rowing'])
  const result = summarizeSets(pages, slots)
  assert.deepEqual(Object.keys(result.sets).sort(), ['Développé couché', 'Planche', 'Rowing'])
  assert.equal(result.totalSets, 3)
  assert.equal(result.totalKg, 900)
})

test('compte la durée jusqu’à la fin des séries', () => {
  const start = Date.parse('2026-12-30T10:00:00Z')
  assert.equal(sessionMinutes(start, start + 52 * 60_000), 52)
  assert.equal(sessionMinutes(start, start + 5_000), 1)
  // Étirements après la dernière série : comptés. Séance terminée le lendemain : arrêtée à la dernière série.
  const lastSet = start + 45 * 60_000
  assert.equal(sessionEnd(lastSet, lastSet + 10 * 60_000), lastSet + 10 * 60_000)
  assert.equal(sessionEnd(lastSet, lastSet + 20 * 3_600_000), lastSet)
  assert.equal(sessionEnd(null, start), start)
})
