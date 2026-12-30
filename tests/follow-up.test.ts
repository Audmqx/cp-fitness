import assert from 'node:assert/strict'
import { test } from 'node:test'
import { macroTargets, phaseWeeks, progressLines, toNumber } from '../src/lib/follow-up.ts'

const phase = (weeks: number) => ({ label: '', weeks, description: '', intensityPct: 0, color: '' })

test('numérote les semaines des phases à la suite', () => {
  assert.deepEqual(phaseWeeks([phase(4), phase(1), phase(0), phase(3)]), ['Semaines 1 à 4', 'Semaine 5', '', 'Semaines 6 à 8'])
})

test('garde le numéro de semaine quand une valeur manque', () => {
  const lines = [
    { label: 'Squat', values: [60, null, 65], color: '' },
    { label: 'Vide', values: [null], color: '' },
  ]
  assert.deepEqual(progressLines(lines), [
    { label: 'Squat', points: [{ week: 1, value: 60 }, { week: 3, value: 65 }] },
  ])
})

test('ignore les objectifs non remplis', () => {
  assert.deepEqual(macroTargets({ kcal: 2000, protein: 0 }).map((target) => target.label), ['Calories'])
  assert.deepEqual(macroTargets(null), [])
})

test('lit les nombres à virgule des anciens dossiers', () => {
  assert.equal(toNumber('22,5'), 22.5)
  assert.equal(toNumber(''), null)
  assert.equal(toNumber('abc'), null)
})
