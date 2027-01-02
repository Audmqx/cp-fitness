import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exampleDayBlocker, recipeView, RECIPES } from '../src/lib/meals.ts'

test('rien pour un mineur, un âge inconnu, un trouble métabolique ou un poids bas', () => {
  const adult = { age: 30, weightKg: 75, heightCm: 178, healthTags: [] }
  assert.equal(exampleDayBlocker(adult), null)
  assert.equal(exampleDayBlocker({ ...adult, weightKg: 0, heightCm: 0 }), null)
  assert.ok(exampleDayBlocker({ ...adult, weightKg: 62 }, 'perte'), 'IMC sous 20')
  assert.equal(exampleDayBlocker({ ...adult, weightKg: 62 }, 'masse'), null)
  for (const risk of [{ age: 0 }, { age: 17 }, { weightKg: 50 }, { healthTags: ['metabo'] }]) assert.ok(exampleDayBlocker({ ...adult, ...risk }))
})

test('les quantités et les allergènes suivent l’objectif', () => {
  const apple = RECIPES.find(({ title }) => title === 'Pomme et amandes')!
  assert.deepEqual(recipeView(apple, 'perte').allergens, ['fruits à coque'])
  assert.deepEqual(recipeView(apple, 'masse').allergens, ['gluten', 'fruits à coque'])
})

test('chaque volaille, viande et poisson cru rappelle la cuisson', () => {
  for (const { title, family, steps } of RECIPES) {
    if (title.includes('sardines')) continue
    if (family === 'volaille' || family === 'viande') assert.ok(steps.some((step) => step.includes('70 °C')), title)
    if (family.startsWith('poisson')) assert.ok(steps.some((step) => step.includes('opaque')), title)
  }
})

test('ni complément, ni calories, ni promesse', () => {
  assert.doesNotMatch(JSON.stringify(RECIPES), /whey|créatine|kcal|calorie|brûle|détox|minceur|maigrir/i)
})

test('chaque plat a son numéro, et les anciens numéros ne changent pas de plat', () => {
  assert.equal(new Set(RECIPES.map(({ id }) => id)).size, RECIPES.length)
  const title = (wanted: string) => RECIPES.find(({ id }) => id === wanted)?.title
  assert.deepEqual(['p1', 'p21', 'c1', 'c20', 'm1', 'm28'].map(title), [
    'Porridge pomme cannelle', 'Tartines avocat et tomate, poire', 'Pomme et amandes', 'Poire et noix',
    'Poulet au curry, riz et brocoli', 'Lentilles, carottes rôties et feta',
  ])
})
