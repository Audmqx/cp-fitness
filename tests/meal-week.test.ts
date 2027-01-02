import assert from 'node:assert/strict'
import { test } from 'node:test'
import { adaptedDay } from '../src/lib/meal-portions.ts'
import { buildWeek, choicesFor, dayRecipes, notYetAvoided, weekDayIndex, weekLimits, withoutAvoided, type MealWeek } from '../src/lib/meal-week.ts'
import { AVOID_GROUPS, isAvoided, recipeById } from '../src/lib/meals.ts'
import { adjustAdvice, adviceFor, B12_ADVICE, FISH_ADVICE } from '../src/lib/nutrition-lists.ts'

const needs = { kcal: 2300, protein: 130 }
const dishes = (week: MealWeek) => week.days.flat().map((id) => recipeById(id)!)

test('sept jours de quatre plats, variés, avec du poisson et des légumes secs', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const week = buildWeek([], seed, needs)!
    assert.deepEqual(week.days.map((day) => day.length), [4, 4, 4, 4, 4, 4, 4])
    assert.equal(new Set(week.days.flat()).size, 28, 'aucun plat deux fois')
    const mains = week.days.flatMap((day) => [day[1], day[3]]).map((id) => recipeById(id)!.family)
    assert.ok(mains.filter((family) => family.startsWith('poisson')).length >= 2)
    assert.ok(mains.includes('poisson gras'))
    assert.ok(mains.filter((family) => family === 'légumes secs').length >= 2)
    for (const day of week.days) assert.notEqual(recipeById(day[1])!.family, recipeById(day[3])!.family)
  }
  assert.deepEqual(buildWeek([], 7, needs), buildWeek([], 7, needs), 'même départ, même semaine')
})

test('aucun aliment à éviter, ni dans les plats, ni dans ce qui est ajouté pour les protéines', () => {
  const cases = [...Object.keys(AVOID_GROUPS).map((id) => [id]), ['lait', 'gluten'], ['lait', 'œufs', 'gluten'], ['viande', 'poissons'], ['Brocoli', 'Petit-suisse 0 %']]
  for (const avoid of cases) {
    for (const wanted of [{ kcal: 1500, protein: 130 }, { kcal: 3200, protein: 180 }]) {
      const week = buildWeek(avoid, 3, wanted)
      assert.ok(week, avoid.join())
      for (const [day] of week.days.entries()) {
        for (const { title, ingredients, allergens } of adaptedDay(dayRecipes(week, day)!, wanted, week.dairy).views) {
          for (const { name } of ingredients) assert.ok(!isAvoided(name, avoid), `${avoid.join()} : ${title}, ${name}`)
          for (const allergen of allergens) assert.ok(!avoid.includes(allergen), `${avoid.join()} : ${title}`)
        }
      }
    }
  }
})

test('éviter un aliment ne change que les plats concernés', () => {
  const week = buildWeek([], 3, needs)!
  const next = withoutAvoided(week, ['poissons'], needs)!
  for (const [day, ids] of week.days.entries()) {
    for (const [slot, id] of ids.entries()) {
      const fish = recipeById(id)!.family.startsWith('poisson')
      assert.equal(next.days[day][slot] === id, !fish)
    }
  }
  assert.ok(dishes(next).every(({ family }) => !family.startsWith('poisson')))
  assert.equal(withoutAvoided(week, ['lait'], needs)!.dairy, false)
  assert.deepEqual(notYetAvoided(week, ['poissons']), ['poissons'], 'semaine faite avant l’ajout')
  assert.deepEqual(notYetAvoided(next, ['poissons']), [])
})

test('plus aucun plat possible : pas de semaine, et le repas concerné est nommé', () => {
  const avoid = ['lait', 'gluten', 'œufs', 'soja', 'arachides', 'sulfites']
  assert.deepEqual(weekLimits(avoid).none, ['Petit-déjeuner'])
  assert.equal(buildWeek(avoid, 1, needs), null)
  assert.equal(withoutAvoided(buildWeek([], 1, needs)!, avoid, needs), null)
  assert.deepEqual(weekLimits([]), { none: [], few: [] })
  assert.ok(choicesFor(0, ['gluten']).length >= 3)
})

test('un plat inconnu rend le jour illisible, sans erreur', () => {
  assert.equal(dayRecipes({ days: [['p1', 'zz', 'c1', 'm1']], dairy: true }, 0), null)
  assert.equal(dayRecipes({ days: [], dairy: true }, 3), null)
})

test('la semaine s’ouvre sur le jour de l’appareil', () => {
  assert.equal(weekDayIndex(new Date(2027, 0, 4)), 0)
  assert.equal(weekDayIndex(new Date(2027, 0, 10)), 6)
})

test('les conseils suivent les aliments à éviter', () => {
  const all = adviceFor([])
  assert.ok(B12_ADVICE.startsWith('Sans viande ni poisson'), 'début cherché par HealthData.php')
  assert.ok(all.includes(FISH_ADVICE) && !all.includes(B12_ADVICE))
  assert.ok(!adviceFor(['poissons']).includes(FISH_ADVICE))
  const vegetarian = adjustAdvice(all, ['viande', 'poissons'])
  assert.ok(vegetarian.includes(B12_ADVICE) && !vegetarian.includes(FISH_ADVICE))
  assert.ok(!adjustAdvice(vegetarian, ['poissons']).includes(B12_ADVICE))
  assert.deepEqual(adjustAdvice([], ['viande', 'poissons']), [], 'rien de coché sans le coach')
})
