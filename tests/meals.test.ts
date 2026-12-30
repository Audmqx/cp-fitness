import assert from 'node:assert/strict'
import { test } from 'node:test'
import { anotherIdea, CYCLE_DAYS, dayNumber, ideasOfTheDay, recipeView, RECIPES, type Catalogue } from '../src/lib/meals.ts'

const day = (offset: number) => new Date(2027, 2, 20 + offset, 12)
const mains = (offset: number, catalogue: Catalogue) =>
  ideasOfTheDay(day(offset), catalogue).filter(({ slot }) => slot === 'Déjeuner' || slot === 'Dîner').map(({ recipe }) => recipe)

for (const catalogue of ['leger', 'copieux'] as const) {
  test(`${catalogue} : 14 jours sans revoir le même plat, à n'importe quel moment`, () => {
    for (let start = 0; start < CYCLE_DAYS; start++) {
      const seen = Array.from({ length: CYCLE_DAYS }, (_, i) => ideasOfTheDay(day(start + i), catalogue)).flat()
      assert.equal(new Set(seen.map(({ recipe }) => recipe)).size, CYCLE_DAYS * 4)
    }
  })

  test(`${catalogue} : chaque période de 7 jours reste variée`, () => {
    for (let start = 0; start < CYCLE_DAYS; start++) {
      const count: Record<string, number> = {}
      for (let i = 0; i < 7; i++) for (const { family } of mains(start + i, catalogue)) count[family] = (count[family] ?? 0) + 1
      assert.deepEqual(count, { volaille: 3, œufs: 2, 'légumes secs': 3, 'poisson blanc': 1, 'poisson gras': 1, viande: 2, 'tofu et fromage': 2 })
    }
  })
}

test('les deux catalogues ne montrent jamais le même plat le même jour', () => {
  for (let i = 0; i < CYCLE_DAYS; i++) {
    const light = ideasOfTheDay(day(i), 'leger').map(({ recipe }) => recipe)
    assert.ok(ideasOfTheDay(day(i), 'copieux').every(({ recipe }) => !light.includes(recipe)))
  }
})

test('le jour change à minuit, y compris au changement d’heure', () => {
  assert.equal(dayNumber(new Date(2027, 2, 28, 0, 0)) - dayNumber(new Date(2027, 2, 27, 23, 59)), 1)
  assert.equal(dayNumber(new Date(2027, 2, 29, 0, 0)) - dayNumber(new Date(2027, 2, 28, 23, 59)), 1)
})

test('une autre idée reste dans la même famille et change de plat', () => {
  for (const recipe of RECIPES) {
    const next = anotherIdea(recipe, [recipe])
    assert.equal(next.family, recipe.family)
    assert.notEqual(next, recipe)
  }
})

test('les allergènes suivent les ingrédients réellement affichés', () => {
  const apple = RECIPES.find(({ title }) => title === 'Pomme et amandes')!
  assert.deepEqual(recipeView(apple, 'leger').allergens, ['fruits à coque'])
  assert.deepEqual(recipeView(apple, 'copieux').allergens, ['gluten', 'fruits à coque'])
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
