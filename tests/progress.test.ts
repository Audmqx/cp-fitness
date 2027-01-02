import assert from 'node:assert/strict'
import { test } from 'node:test'
import { attendanceLine, loadLines, sessionLoadLines } from '../src/lib/follow-up.ts'
import { isPossible, parseMeasure, USUAL_MEASURES, withProtocolTests } from '../src/lib/measures.ts'
import { oldValues, WITHOUT_OLD_VALUES } from '../src/lib/old-values.ts'
import { estimateOneRepMax, withProtocolMobility } from '../src/lib/protocols.ts'
import { weekPosition } from '../src/lib/program-weeks.ts'

test('ajouter un bilan ne remplace aucun résultat', () => {
  const first = withProtocolMobility([], 1)
  const noted = first.map((row, index) => (index === 0 ? { ...row, score: '8 cm' } : row))
  const full = withProtocolMobility(noted, 3)
  assert.equal(full[0].score, '8 cm')
  assert.ok(full.length > first.length)
  assert.equal(new Set(full.map((row) => row.test)).size, full.length)
  assert.equal(withProtocolMobility(full, 2).length, full.length)
})

test('les tests chiffrés du bilan rejoignent les mesures', () => {
  const start = withProtocolTests({ metrics: [], records: [] }, 1)
  assert.deepEqual(start.metrics.slice(0, USUAL_MEASURES.length), USUAL_MEASURES)
  assert.ok(start.metrics.some(({ id }) => id === 'ruffier'))
  const own = [{ id: 'plank', label: 'Ma planche', unit: 's', group: 'test' as const, hidden: true }]
  const full = withProtocolTests({ metrics: own, records: [] }, 3)
  assert.deepEqual(full.metrics[0], own[0])
  assert.equal(full.metrics.filter(({ id }) => id === 'plank').length, 1)
})

test('un ressenti va de 1 à 10', () => {
  assert.ok(isPossible('feeling', 10) && isPossible('body', 82))
  assert.ok(!isPossible('feeling', 0) && !isPossible('feeling', 11))
})

test('garde les anciennes valeurs notées, pas les 5 sur 10 inventés par l’écran', () => {
  assert.deepEqual(
    oldValues({
      wellbeing: { energie: { initial: 4, current: 7 }, sommeil: { initial: 5, current: 5 } },
      monthlyMetrics: [{ label: 'Mollet', start: 36, current: 37, unit: 'cm', step: 0.1, direction: 'up' }],
      physicalTests: {
        cardio: [{ test: 'Ruffier', level: 'Tous niveaux', minutes: 5, result: '7,5', interpretation: 'Moyen' }],
        strength: [
          { test: 'Gainage', side: 'Droit', minutes: 1, score: '45 s', alertLimit: '', normal: '' },
          { test: 'Pompes', side: 'Bi', minutes: 1, score: '', alertLimit: '', normal: '' },
        ],
      },
    }),
    [
      { label: 'Énergie', text: '4 au départ, puis 7 sur 10' },
      { label: 'Mollet', text: '36 cm au départ, puis 37 cm' },
      { label: 'Ruffier', text: '7,5, Moyen' },
      { label: 'Gainage, côté droit', text: '45 s' },
    ],
  )
  assert.deepEqual(oldValues(WITHOUT_OLD_VALUES), [])
})

test('estime une charge maximale sans chiffre absurde', () => {
  assert.equal(estimateOneRepMax(100, 1), 100)
  assert.equal(estimateOneRepMax(60, 10), 80)
  assert.equal(estimateOneRepMax(60, 11), null)
  assert.equal(estimateOneRepMax(0, 5), null)
  assert.equal(estimateOneRepMax(60, 2.5), null)
})

test('trace les charges et les semaines finies', () => {
  const [line] = sessionLoadLines([{ label: 'Squat', points: [{ date: '2026-12-01T10:00:00Z', value: 20 }, { date: '2026-12-08T10:00:00Z', value: 22.5 }] }])
  assert.equal(line.points[1].x - line.points[0].x, 7)
  assert.deepEqual(sessionLoadLines(undefined), [])
  const weeks = [{ monday: new Date(2026, 11, 28), done: 1 }, { monday: new Date(2026, 11, 21), done: 2 }, { monday: new Date(2026, 11, 14), done: 3 }]
  assert.deepEqual(attendanceLine(weeks).points.map((point) => point.value), [3, 2])
})

test('une seule courbe par exercice, celle des séances d’abord', () => {
  const sessions = [{ label: 'Squat gobelet', points: [{ date: '2026-12-01T10:00:00Z', value: 20 }, { date: '2026-12-08T10:00:00Z', value: 22 }] }]
  const manual = [
    { label: ' squat  Gobelet', values: [18, 20], color: '' },
    { label: 'Tirage', values: [30], color: '' },
  ]
  assert.deepEqual(loadLines(sessions, manual).map(({ label }) => label), ['Squat gobelet', 'Tirage (noté par le coach)'])
  assert.equal(loadLines([], manual).length, 2)
})

test('comprend une valeur tapée avec son unité', () => {
  assert.equal(parseMeasure('82 kg', 'kg'), 82)
  assert.equal(parseMeasure('7/10', 'sur 10'), 7)
  assert.equal(parseMeasure(' 79,5 ', 'kg'), 79.5)
  assert.equal(parseMeasure('82 ou 83', 'kg'), null)
  assert.equal(parseMeasure('0,9 m', 'cm'), null)
  assert.equal(parseMeasure('', 'kg'), null)
})

test('situe une semaine du programme', () => {
  assert.equal(weekPosition('2026-12-28', 1), '4 janv. au 10 janv.')
  assert.equal(weekPosition(null, 1), '')
})
