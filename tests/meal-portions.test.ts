import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FOOD_CATALOG } from '../src/lib/food-catalog.ts'
import { adaptedDay, dayNeeds, kcalRange, NUTRITION, quantityGrams } from '../src/lib/meal-portions.ts'
import { RECIPES } from '../src/lib/meals.ts'
import { calculateBmr } from '../src/lib/protocols.ts'

const list = (prefix: string) => RECIPES.filter(({ id }) => id.startsWith(prefix))
/** 14 journées qui passent par tous les déjeuners et dîners. */
const days = Array.from({ length: 14 }, (_, day) => [list('p')[day], list('m')[day * 2], list('c')[day], list('m')[day * 2 + 1]])
const profile = { sex: 'Homme', weightKg: 75, heightCm: 178, age: 30, healthTags: [] as string[] }
const activity = { pro: 'bureau', sport: 's34', neat: 'n0' }

test('chaque ingrédient a ses valeurs et un poids, sauf épices et assaisonnements', () => {
  const free = ['Cannelle', 'Levure chimique', 'Curry en poudre', 'Vinaigre', 'Cumin', 'Paprika', 'Herbes']
  for (const { title, ingredients } of RECIPES) {
    for (const [name, ...quantities] of ingredients) {
      if (free.includes(name)) continue
      assert.ok(NUTRITION[name], `${title} : ${name}`)
      for (const quantity of quantities) if (quantity && quantity !== '—') assert.ok(quantityGrams(name, quantity) > 0, `${name} ${quantity}`)
    }
  }
})

test('mêmes valeurs que la bibliothèque d’aliments quand la fiche Ciqual est la même', () => {
  for (const [name, [ciqual, kcal, protein]] of Object.entries(NUTRITION)) {
    const food = FOOD_CATALOG.find((entry) => entry.ciqual === ciqual)
    if (food) assert.ok(Math.abs(food.kcal - kcal) <= 1 && Math.abs(food.protein - protein) <= 0.1, name)
  }
})

test('quantités écrites en cuisine', () => {
  assert.equal(quantityGrams('Pomme', '1/2'), 75)
  assert.equal(quantityGrams('Huile d’olive', '2 c. à soupe'), 26)
  assert.equal(quantityGrams('Lait', '200 ml'), 200)
  assert.equal(quantityGrams('Herbes', 'à volonté'), 0)
})

test('besoins : mêmes fourchettes que l’outil du bilan, rien si l’activité manque ou si le calcul est bloqué', () => {
  assert.deepEqual(dayNeeds(profile, 'masse', { activity, proteinPerKg: 1.8 }), { kcal: 2550, protein: 135 })
  assert.deepEqual(dayNeeds(profile, 'perte', { activity, proteinPerKg: 2.2 }), { kcal: 1900, protein: 165 })
  assert.equal(dayNeeds(profile, 'masse', { activity: { ...activity, sport: '' }, proteinPerKg: 1.8 }), null)
  for (const risk of [{ age: 17 }, { weightKg: 50 }, { healthTags: ['metabo'] }]) {
    assert.equal(dayNeeds({ ...profile, ...risk }, 'masse', { activity, proteinPerKg: 1.8 }), null)
  }
  assert.equal(dayNeeds({ ...profile, weightKg: 60 }, 'perte', { activity, proteinPerKg: 1.8 }), null, 'déjà proche du minimum')
})

test('un cas courant atteint ses calories chaque jour, et ses protéines presque toujours', () => {
  const needs = { kcal: 2550, protein: 135 }
  for (const day of days) {
    const { total } = adaptedDay(day, needs)
    assert.ok(Math.abs(total.kcal - needs.kcal) < 80, `${total.kcal}`)
    assert.ok(total.protein > 125 && total.protein < 145, `${total.protein}`)
  }
})

test('même avec des cibles extrêmes, aucune portion de viande, poisson ou féculent déraisonnable', () => {
  for (const needs of [{ kcal: 1300, protein: 200 }, { kcal: 5000, protein: 300 }]) {
    for (const { views } of days.map((day) => adaptedDay(day, needs))) {
      for (const { name, quantity } of views.flatMap(({ ingredients }) => ingredients)) {
        const grams = quantityGrams(name, quantity)
        if (/poulet|Dinde|cabillaud|colin/.test(name)) assert.ok(grams >= 65 && grams <= 250, `${name} ${quantity}`)
        if (/sec\)|Flocons/.test(name)) assert.ok(grams >= 20 && grams <= 160, `${name} ${quantity}`)
      }
    }
  }
})

test('les petits-suisses ajoutés signalent le lait', () => {
  const views = days.flatMap((day) => adaptedDay(day, { kcal: 2550, protein: 165 }).views)
  const added = views.filter(({ ingredients }) => ingredients.some(({ quantity }) => quantity.includes('en dessert')))
  assert.ok(added.length > 0)
  for (const { title, allergens } of added) assert.ok((allergens as string[]).includes('lait'), title)
})

test('perte de poids avec peu de calories : jamais plus de 15 % au-dessus de la cible', () => {
  for (const day of days) {
    const { total } = adaptedDay(day, { kcal: 1450, protein: 110 })
    assert.ok(total.kcal < 1450 * 1.15, `${total.kcal}`)
  }
})

test('calories en plus ou en moins : dans les limites, conseillé par défaut', () => {
  const settings = { activity, proteinPerKg: 1.8 }
  const kcal = (goal: 'perte' | 'masse', kcalAdjust: number, who = profile) => dayNeeds(who, goal, { ...settings, kcalAdjust })?.kcal
  assert.deepEqual(kcalRange(profile, 'masse', settings), { maintenance: 2300, advised: 2550, min: 2400, max: 2750 })
  assert.deepEqual(kcalRange(profile, 'perte', settings), { maintenance: 2300, advised: 1900, min: 1750, max: 2200 })
  assert.equal(kcal('masse', 100), 2650)
  assert.equal(kcal('perte', -100), 1800)
  assert.equal(kcal('masse', 9000), 2750)
  assert.equal(dayNeeds(profile, 'masse', settings)?.kcal, 2550, 'réglage enregistré avant cet ajout')
  assert.equal(kcal('perte', -9000), 1750)
  assert.equal(kcal('perte', 9000), 2200)
})

test('une sèche accélérée ne descend jamais sous le métabolisme de base', () => {
  for (const sex of ['Homme', 'Femme']) {
    for (let weightKg = 55; weightKg <= 130; weightKg += 5) {
      for (const sport of ['s0', 's12', 's34', 's56']) {
        const who = { ...profile, sex, weightKg, heightCm: 168 }
        const needs = dayNeeds(who, 'perte', { activity: { ...activity, sport }, proteinPerKg: 1.8, kcalAdjust: -9000 })
        if (needs) assert.ok(needs.kcal >= calculateBmr(who)!, `${sex} ${weightKg} ${sport}`)
      }
    }
  }
})

test('maintien : autour du maintien, 100 kcal de plus ou de moins au plus', () => {
  const settings = { activity, proteinPerKg: 1.6 }
  assert.deepEqual(kcalRange(profile, 'maintien', settings), { maintenance: 2300, advised: 2300, min: 2200, max: 2400 })
  assert.deepEqual(dayNeeds(profile, 'maintien', settings), { kcal: 2300, protein: 120 })
  assert.ok(dayNeeds({ ...profile, weightKg: 60 }, 'maintien', settings), 'possible quand la perte ne l’est pas')
})

test('sans laitages : aucun petit-suisse ajouté, même s’il manque des protéines', () => {
  const views = days.flatMap((day) => adaptedDay(day, { kcal: 2550, protein: 165 }, false).views)
  assert.ok(views.every(({ ingredients }) => ingredients.every(({ quantity }) => !quantity.includes('en dessert'))))
})
