import assert from 'node:assert/strict'
import { test } from 'node:test'
import { measureLines, normalizeMeasureLog, previousValue, today, MEASURE_CATALOG } from '../src/lib/measures.ts'

const metric = (id: string, group: 'body' | 'test' = 'body') => ({ id, label: id, unit: '', group })

const log = {
  metrics: [metric('poids'), metric('vide'), metric('gainage', 'test')],
  records: [
    { date: '2027-02-01', values: { poids: 80, gainage: 45 } },
    { date: '', values: { poids: 99 } },
    { date: '0002-01-05', values: { poids: 98 } },
    { date: '2027-01-05', values: { poids: 82.5, vide: null } },
  ],
}

test('trace chaque mesure par date, sans valeur vide ni date incomplète', () => {
  const lines = measureLines(log, 'body')
  assert.deepEqual(lines.map((line) => line.label), ['poids'])
  assert.deepEqual(lines[0].points.map((point) => point.value), [82.5, 80])
  assert.equal(lines[0].points[1].x - lines[0].points[0].x, 27)
  assert.equal(measureLines(log, 'test')[0].points[0].value, 45)
  assert.deepEqual(measureLines(null, 'body'), [])
})

test('retrouve la valeur précédente', () => {
  assert.equal(previousValue(log, 'poids', '2027-02-01')?.value, 82.5)
  assert.equal(previousValue(log, 'poids', '2027-01-05'), undefined)
})

test('accepte un dossier sans mesures et les objets vides du serveur', () => {
  assert.deepEqual(normalizeMeasureLog(undefined), { metrics: [], records: [] })
  const stored = JSON.parse('{"metrics":[],"records":[{"date":null,"values":[]}]}')
  assert.deepEqual(normalizeMeasureLog(stored).records, [{ date: '', values: {} }])
})

test('donne la date du jour et des mesures sans doublon', () => {
  assert.equal(today(new Date(2027, 0, 5, 23, 30)), '2027-01-05')
  assert.equal(new Set(MEASURE_CATALOG.map((item) => item.id)).size, MEASURE_CATALOG.length)
})
