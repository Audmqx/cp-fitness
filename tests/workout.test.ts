import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildWorkoutPages, countDoneSets, effortAdvice, firstIncompletePage, formatPlan, formatRest, missingSetCount, movedRowKeys, parseNumber, proposedSet, sessionEnd, sessionMinutes, setKey, summarizeSets, unsavedSets } from '../src/lib/workout.ts'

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

test('propose la charge prévue et le bas de la fourchette, puis recopie la série précédente du jour', () => {
  const plan = { reps: '8–10', load: '22 kg' }
  assert.deepEqual(proposedSet(plan, 0, [], null), { load: '22', reps: '8', note: '' })
  assert.deepEqual(proposedSet(plan, 2, [done('24', '9'), null], null), { load: '24', reps: '9', note: '' })
})

const lastTime = { exercise: 'Squat', performedAt: '2026-01-01', sets: [{ load: '20', reps: '10', note: null }, { load: '20', reps: '9', note: null }] }

test('reprend la dernière fois sans contredire ce que le coach a prévu', () => {
  assert.deepEqual(proposedSet({ reps: '8–10', load: '' }, 1, [], lastTime), { load: '20', reps: '9', note: '' })
  assert.deepEqual(proposedSet({ reps: '8–10', load: '20' }, 4, [], lastTime), { load: '20', reps: '9', note: '' })
  // Nouvelle charge ou nouvelle fourchette : les répétitions d'avant ne valent plus.
  assert.equal(proposedSet({ reps: '8–10', load: '25' }, 0, [], lastTime).reps, '8')
  assert.equal(proposedSet({ reps: '5–6', load: '20' }, 0, [], lastTime).reps, '5')
})

test('une charge prévue écrite en texte ne ramène pas l’ancienne charge', () => {
  for (const load of ['15–17,5 kg', 'léger', 'poids du corps']) assert.equal(proposedSet({ reps: '8', load }, 0, [], lastTime).load, '')
})

test('ne devine pas des répétitions illisibles', () => {
  for (const reps of ['max', '3x10', '', '400 m', '45 secondes', "1'30", '12-10-8', '12/10/8', '12, 10, 8', '20–30 s']) {
    assert.equal(proposedSet({ reps, load: '' }, 0, [], null).reps, '', reps)
  }
  for (const reps of ['10', '10 par jambe', '10/jambe', '10–12 reps', '10 répétitions']) {
    assert.equal(proposedSet({ reps, load: '' }, 0, [], null).reps, '10', reps)
  }
})

test('compte les séries pas validées, même jamais touchées', () => {
  assert.equal(missingSetCount(pages, {}), 6)
  assert.equal(firstIncompletePage(pages, { 'b0-r0-Développé couché': [done('40', '8'), done('40', '8')] }), 1)
  assert.equal(missingSetCount(pages, { 'b0-r0-Développé couché': [done('40', '8')], 'b9-r9-Ancien': [done('10', '8')] }), 5)
})

test('écrit les consignes en mots simples', () => {
  assert.equal(formatPlan({ sets: '3', reps: '8–10' }), '3 séries de 8–10 répétitions')
  assert.equal(formatPlan({ sets: '1', reps: '40 s' }), '1 série de 40 s')
  assert.equal(formatRest('90 s'), 'Repos : 90 s')
  assert.equal(formatRest('—'), '')
  assert.match(effortAdvice('2'), /^Gardez 2 répétitions en réserve/)
  assert.match(effortAdvice('1'), /^Gardez 1 répétition en réserve/)
  assert.match(effortAdvice('1-2'), /^Gardez 1 à 2 répétitions en réserve/)
  assert.match(effortAdvice('0'), /^Aucune répétition en réserve/)
  assert.match(effortAdvice('0–1'), /^Gardez 1 répétition en réserve au maximum/)
  assert.equal(effortAdvice(''), '')
})
