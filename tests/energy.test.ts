import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateBmr, calculateMacros, energyBlocker, energyTargets, isUnderage } from '../src/lib/protocols.ts'

const adult = { weightKg: 60, heightCm: 165, age: 40, sex: 'Femme', healthTags: [] as string[] }

test('ne calcule rien si une information manque', () => {
  assert.match(energyBlocker({ ...adult, sex: '' }) ?? '', /le sexe/)
  assert.equal(calculateBmr({ ...adult, sex: '' }), null)
  assert.equal(calculateBmr({ ...adult, weightKg: 0 }), null)
  assert.equal(energyTargets(null, 1.5), null)
})

test('ne calcule rien pour un mineur ou un trouble métabolique', () => {
  assert.equal(calculateBmr({ ...adult, age: 17 }), null)
  assert.notEqual(calculateBmr({ ...adult, age: 18 }), null)
  assert.equal(calculateBmr({ ...adult, healthTags: ['metabo'] }), null)
})

test('ne propose aucun déficit à une personne déjà trop légère', () => {
  assert.match(energyBlocker({ ...adult, age: 25, weightKg: 45, heightCm: 170 }) ?? '', /Poids bas/)
  assert.equal(energyBlocker({ ...adult, weightKg: 54, heightCm: 170 }), null)
})

test('ne calcule rien avec un poids ou une taille impossible', () => {
  assert.match(energyBlocker({ ...adult, weightKg: 600 }) ?? '', /Poids à vérifier/)
  assert.match(energyBlocker({ ...adult, heightCm: 16 }) ?? '', /Taille à vérifier/)
})

test('le déficit ne passe jamais sous le métabolisme de base', () => {
  const bmr = calculateBmr(adult)
  assert.equal(bmr, 1270)
  assert.deepEqual(energyTargets(bmr, 1.2), { maintenance: 1524, deficit: 1270, surplus: 1824, deficitLimited: true })
  assert.deepEqual(energyTargets(1800, 1.5), { maintenance: 2700, deficit: 2200, surplus: 3000, deficitLimited: false })
})

test('les macros correspondent toujours aux calories annoncées', () => {
  for (const weightKg of [45, 70, 100, 140, 200]) {
    for (const kcal of [1100, 1500, 2200, 3500]) {
      const { protein, carbs, fat } = calculateMacros(kcal, weightKg)
      assert.ok(Math.abs(protein * 4 + carbs * 4 + fat * 9 - kcal) <= 2, `${weightKg} kg, ${kcal} kcal`)
      assert.ok(carbs > 0)
    }
  }
})

test('signale un âge de moins de 18 ans, pas un âge vide', () => {
  assert.equal(isUnderage('17'), true)
  assert.equal(isUnderage('18'), false)
  assert.equal(isUnderage(''), false)
})
