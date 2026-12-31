import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ALLERGENS, dayNumber, exampleDay, recipeView, RECIPES, type Avoid } from '../src/lib/meals.ts'

const nothing: Avoid = { allergens: [], meat: false, pork: false }
const goals = ['perte', 'masse'] as const

test('la journée a toujours quatre repas, avec un déjeuner et un dîner de familles différentes', () => {
  for (const goal of goals) {
    for (let turn = 0; turn < 60; turn++) {
      const day = exampleDay(goal, nothing, turn)
      assert.deepEqual(day.map(({ slot }) => slot), ['Petit-déjeuner', 'Déjeuner', 'Collation', 'Dîner'])
      assert.ok(day.every(({ recipe }) => recipe))
      assert.notEqual(day[1].recipe!.family, day[3].recipe!.family)
    }
  }
})

test('un allergène coché n’apparaît jamais, seul ou avec un autre', () => {
  for (const goal of goals)
    for (const first of ALLERGENS)
      for (const second of ALLERGENS)
        for (let turn = 0; turn < 28; turn++)
          for (const { recipe } of exampleDay(goal, { ...nothing, allergens: [first, second] }, turn)) {
            if (!recipe) continue
            const { allergens } = recipeView(recipe, goal)
            assert.ok(!allergens.includes(first) && !allergens.includes(second), recipe.title)
          }
})

test('sans viande ni poisson, ou sans porc', () => {
  const animal = /poulet|dinde|porc|steak|colin|cabillaud|saumon|sardine/i
  for (const goal of goals)
    for (let turn = 0; turn < 28; turn++) {
      const text = (avoid: Avoid) => JSON.stringify(exampleDay(goal, avoid, turn))
      assert.doesNotMatch(text({ ...nothing, meat: true }), animal)
      assert.doesNotMatch(text({ ...nothing, pork: true }), /porc/i)
    }
})

test('tout exclure laisse des repas vides, sans erreur', () => {
  const day = exampleDay('perte', { allergens: ALLERGENS, meat: true, pork: true }, 3)
  assert.equal(day.length, 4)
  assert.equal(day[3].recipe, null)
})

test('un petit-déjeuner existe sans gluten, sans lait ni œufs, et jamais le même plat midi et soir', () => {
  for (const goal of goals)
    for (let turn = 0; turn < 28; turn++) {
      assert.ok(exampleDay(goal, { allergens: ['gluten', 'lait', 'œufs'], meat: true, pork: true }, turn)[0].recipe)
      const day = exampleDay(goal, { ...nothing, allergens: ['gluten', 'céleri'], meat: true }, turn)
      assert.ok(day[3].recipe === null || day[1].recipe !== day[3].recipe)
    }
})

test('des œufs à un seul repas de la journée, même en écartant un allergène', () => {
  for (const avoid of [nothing, ...ALLERGENS.map((allergen) => ({ ...nothing, allergens: [allergen] }))])
    for (let turn = 0; turn < 100; turn++) {
      const day = exampleDay('masse', avoid, turn).filter(({ recipe }) => recipe?.ingredients.some(([name]) => name === 'Œufs'))
      assert.ok(day.length <= 1, `${avoid.allergens} ${turn}`)
    }
})

test('14 jours sans revoir un plat, et le jour change à minuit même au changement d’heure', () => {
  for (let start = 0; start < 14; start++) {
    const seen = Array.from({ length: 14 }, (_, n) => exampleDay('masse', nothing, start + n)).flat()
    assert.equal(new Set(seen.map(({ recipe }) => recipe)).size, 56)
  }
  assert.equal(dayNumber(new Date(2027, 2, 29, 0, 0)) - dayNumber(new Date(2027, 2, 28, 23, 59)), 1)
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
