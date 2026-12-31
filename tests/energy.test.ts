import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateBmr, energyBlocker, energyEstimates, proteinGramsPerDay } from '../src/lib/protocols.ts'

const adult = { weightKg: 60, heightCm: 165, age: 40, sex: 'Femme', healthTags: [] as string[] }

test('ne calcule rien si une information manque', () => {
  assert.match(energyBlocker({ ...adult, sex: '' }) ?? '', /le sexe/)
  assert.equal(calculateBmr({ ...adult, sex: '' }), null)
  assert.equal(calculateBmr({ ...adult, weightKg: 0 }), null)
  assert.equal(energyEstimates({ ...adult, weightKg: 0 }, 1.5), null)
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

test('la sèche ne passe jamais sous le métabolisme de base', () => {
  assert.equal(calculateBmr(adult), 1270)
  // 1 500 - 300 = 1 200, sous 1 270 : aucune sèche.
  assert.deepEqual(energyEstimates(adult, 1.2), { maintenance: 1500, deficit: null, surplus: [1700, 1800], margin: 150 })
  // Borne basse relevée à 1 300.
  assert.deepEqual(energyEstimates(adult, 1.35)?.deficit, [1300, 1400])
  assert.deepEqual(energyEstimates(adult, 1.6), { maintenance: 2050, deficit: [1550, 1750], surplus: [2250, 2350], margin: 210 })
})

test('aucune sèche quand le poids est proche du minimum', () => {
  assert.equal(energyEstimates({ ...adult, weightKg: 54, heightCm: 170 }, 1.8)?.deficit, null)
})

test('les protéines suivent le réglage du coach, sans gonfler avec un poids très élevé', () => {
  assert.equal(proteinGramsPerDay(80, 180, 1.5), 120)
  assert.equal(proteinGramsPerDay(80, 180, 2.2), 175)
  assert.equal(proteinGramsPerDay(150, 180, 2), proteinGramsPerDay(97.2, 180, 2))
})
