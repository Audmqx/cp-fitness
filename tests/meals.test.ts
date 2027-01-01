import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayNumber, exampleDay, exampleDayBlocker, recipeView, RECIPES } from '../src/lib/meals.ts'

const days = Array.from({ length: 14 }, (_, day) => exampleDay(day))

test('quatre repas par jour, 14 jours sans revoir un plat, puis on recommence', () => {
  for (const day of days) assert.deepEqual(day.map(({ slot }) => slot), ['Petit-déjeuner', 'Déjeuner', 'Collation', 'Dîner'])
  assert.equal(new Set(days.flat().map(({ recipe }) => recipe)).size, RECIPES.length)
  assert.deepEqual(exampleDay(14), days[0])
})

test('déjeuner et dîner de familles différentes, des œufs à un seul repas par jour', () => {
  for (const day of days) {
    assert.notEqual(day[1].recipe.family, day[3].recipe.family)
    const eggs = day.filter(({ recipe }) => recipe.ingredients.some(([name]) => name === 'Œufs'))
    assert.ok(eggs.length <= 1, eggs.map(({ recipe }) => recipe.title).join())
  }
})

test('le jour change à minuit, même au changement d’heure', () => {
  assert.equal(dayNumber(new Date(2027, 2, 29, 0, 0)) - dayNumber(new Date(2027, 2, 28, 23, 59)), 1)
})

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
