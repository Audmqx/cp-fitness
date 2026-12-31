import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FOOD_CATALOG } from '../src/lib/food-catalog.ts'
import {
  checkFoods,
  energyKcal,
  findReference,
  foodGrams,
  itemFromFood,
  matchesFood,
  mealKcal,
  missingFoods,
  toLibraryFood,
  uncheckedFoods,
} from '../src/lib/foods.ts'

const food = (name: string, protein = 0, carbs = 0, fat = 0, fiber = 0, kcal = 0) => ({ name, category: '', protein, carbs, fat, fiber, kcal })

test('table de référence : noms et codes uniques, calories cohérentes avec les macros', () => {
  assert.equal(new Set(FOOD_CATALOG.map((item) => item.ciqual)).size, FOOD_CATALOG.length)
  const names = FOOD_CATALOG.flatMap((item) => [item.name, ...(item.aliases ?? [])])
  assert.equal(new Set(names).size, names.length)
  for (const item of FOOD_CATALOG) {
    assert.ok(Math.abs(energyKcal(item) - item.kcal) <= Math.max(17, item.kcal * 0.12), item.name)
    assert.ok(item.protein + item.carbs + item.fat + item.fiber <= 101, item.name)
    assert.equal(findReference(item.name), item)
    assert.equal(foodGrams(item.name), 100, item.name)
  }
  assert.deepEqual(checkFoods(FOOD_CATALOG.map(toLibraryFood)), [])
})

test('lit le poids dans le nom', () => {
  assert.equal(foodGrams('Blanc de poulet 150g'), 150)
  assert.equal(foodGrams('Avocat 1/2 (75g)'), 75)
  assert.equal(foodGrams('Fromage blanc 0% 200 g'), 200)
  assert.equal(foodGrams('Lait demi-écrémé 200ml'), 200)
  assert.equal(foodGrams('Fromage blanc 0 %'), 100)
  assert.equal(foodGrams('Banane (1)'), null)
  assert.equal(foodGrams('Miel 1 cs'), null)
  assert.equal(foodGrams('Barre 20g protéines'), null)
})

test('calcule un aliment selon la quantité, puis le total du plat', () => {
  const rice = itemFromFood(food('Riz blanc cuit', 3.3, 33.2, 0.7, 1.4, 155), 150)
  assert.deepEqual(rice, { name: 'Riz blanc cuit (150 g)', protein: 4.9, carbs: 49.8, fat: 1, fiber: 2.1 })
  const chicken = itemFromFood(food('Blanc de poulet 150g', 45, 0, 3, 0, 207), 100)
  assert.equal(chicken.name, 'Blanc de poulet (100 g)')
  assert.equal(chicken.protein, 30)
  assert.equal(itemFromFood(food('Avocat 1/2 (75g)', 1, 1, 15), 75).name, 'Avocat (75 g)')
  assert.equal(itemFromFood(food('Riz (100 g cru)', 7, 77), 80).name, 'Riz cru (80 g)')
  assert.equal(itemFromFood(food('Pain (2 tranches, 60g)', 5, 26), 80).name, 'Pain (80 g)')
  assert.equal(itemFromFood(food('Banane (1)', 1, 24), 2).name, 'Banane (1) × 2')
  assert.equal(itemFromFood(food('Banane (1)', 1, 24), 2).carbs, 48)
  assert.equal(mealKcal([rice, chicken]), 370)
  assert.equal(mealKcal([]), 0)
})

test('signale les valeurs éloignées, avec une correction seulement si l’aliment est reconnu', () => {
  const issues = checkFoods([
    food('Avocat entier (150g)', 3, 4, 22, 8, 240),
    food('Amandes 30g', 6, 5, 25, 4, 174),
    food('Barre protéinée (1)', 20, 25, 7, 3, 400),
    food(''),
  ])
  assert.deepEqual(issues, [
    {
      index: 1,
      expectedKcal: 277,
      reference: 'Amandes',
      suggestion: { name: 'Amandes 30g', protein: 6.8, carbs: 2.9, fat: 15.4, fiber: 3.8, kcal: 185 },
    },
    { index: 2, expectedKcal: 249 },
  ])
  const veal = checkFoods([food('Veau 150g', 60, 0, 5, 0, 285)])
  assert.equal(veal[0].suggestion?.name, 'Veau, escalope crue (150 g)')
  assert.equal(uncheckedFoods([food('Banane (1)'), food('Skyr'), food('Riz blanc cuit')]).length, 2)
})

test('ne propose que les aliments absents', () => {
  const missing = missingFoods([food('blanc de poulet 100g'), food('Ma recette')])
  assert.equal(missing.length, FOOD_CATALOG.length - 1)
  assert.equal(missing.some((item) => item.name === 'Poulet, filet cuit'), false)
  assert.equal(missingFoods(FOOD_CATALOG.map(toLibraryFood)).length, 0)
})

test('cherche sans accents, ligature ni type d’apostrophe', () => {
  const search = (query: string) => FOOD_CATALOG.map(toLibraryFood).filter((item) => matchesFood(item, query))
  assert.equal(search("flocons d'avoine").length, 1)
  assert.ok(search('oeuf').length >= 4)
  assert.equal(search('zzz').length, 0)
})
