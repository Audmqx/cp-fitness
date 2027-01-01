import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FOOD_CATALOG, RAW_FOODS } from '../src/lib/food-catalog.ts'
import {
  checkFoods,
  cookFoods,
  energyKcal,
  findReference,
  foodGrams,
  itemFromFood,
  matchesFood,
  mealKcal,
  missingFoods,
  rawFoodIndexes,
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
  const turkey = checkFoods([food('Dinde 150g', 20, 0, 5, 0, 125)])
  assert.equal(turkey[0].suggestion?.name, 'Dinde, escalope cuite (150 g)')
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

test('ne propose cru que ce qui se mange cru', () => {
  for (const item of FOOD_CATALOG) {
    if (/\bcrue?s?\b/i.test(item.name)) assert.equal(item.category, 'Légumes', item.name)
  }
  for (const [raw, cooked] of Object.entries(RAW_FOODS)) {
    assert.ok(findReference(cooked), cooked)
    assert.equal(findReference(raw), undefined, raw)
  }
})

test('remplace les aliments crus enregistrés par leur version cuite, sans doublon', () => {
  const foods = [
    food('Poulet, filet cru', 23.4, 0, 1.5, 0, 110),
    food('Poulet, filet cuit', 30.1, 0, 2, 0, 141),
    food('Steak haché 5% 150g', 33, 0, 8, 0, 200),
    food('Riz (100 g cru)', 7, 77, 1, 1, 350),
    food('Riz blanc cru', 7.4, 77.5, 0.8, 1.5, 350),
    food('Carottes crues', 0.8, 5.2, 0, 2.9, 30),
  ]
  const { known, unknown } = rawFoodIndexes(foods)
  assert.deepEqual([known, unknown], [[0, 2, 3, 4], []])
  const cooked = cookFoods(foods, known)
  assert.equal(cooked.get(0), null)
  assert.deepEqual(cooked.get(2), food('Bœuf, steak haché 5 % cuit (150 g)', 38.3, 0, 8.7, 0, 233))
  assert.equal(cooked.get(3)?.name, 'Riz blanc cuit')
  assert.equal(cooked.get(4), null)
  // Un aliment gardé ne compte pas comme remplacé.
  assert.equal(cookFoods(foods, [4]).get(4)?.name, 'Riz blanc cuit')
})

test('reconnaît les noms courants du cru, et signale les crus inconnus sans les remplacer', () => {
  const cookedName = (name: string) => cookFoods([food(name)], rawFoodIndexes([food(name)]).known).get(0)?.name
  const expected = {
    'Poulet cru': 'Poulet, filet cuit',
    'Blanc de poulet cru': 'Poulet, filet cuit',
    'Dinde crue': 'Dinde, escalope cuite',
    'Escalope de dinde crue': 'Dinde, escalope cuite',
    'Filet de dinde cru': 'Dinde, escalope cuite',
    'Steak haché 5 % cru': 'Bœuf, steak haché 5 % cuit',
    'Bœuf haché 5% cru': 'Bœuf, steak haché 5 % cuit',
    'Steak haché 10 % cru': 'Bœuf, steak haché 10 % cuit',
    'Rumsteck cru': 'Bœuf, rumsteck cuit',
    'Pâtes sèches': 'Pâtes cuites',
    'Pâtes (100 g cru)': 'Pâtes cuites',
    'Riz (poids sec)': 'Riz blanc cuit',
    'Lentilles corail crues': 'Lentilles corail cuites',
    'Pomme de terre crue': 'Pomme de terre cuite à l’eau',
    'Patate douce crue': 'Patate douce cuite',
  }
  for (const [name, cooked] of Object.entries(expected)) assert.equal(cookedName(name), cooked, name)
  const others = ['Jambon cru', 'Jambon sec', 'Raisins secs', 'Dattes sèches', 'Carottes crues', 'Brocoli cru', 'Poulet, filet cuit', 'Dinde'].map((name) => food(name))
  const foods = [...others, { ...food('Autruche crue'), category: 'Viandes' }, { ...food('Chou rave cru'), category: 'Légumes' }, { ...food('Abricots secs'), category: 'Glucides' }]
  assert.deepEqual(rawFoodIndexes(foods), { known: [], unknown: [5, 8] })
  assert.equal(cookFoods(foods, [8]).get(8), null)
})
