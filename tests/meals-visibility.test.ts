import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ProgramData } from '../src/api/coachApi.ts'
import { showsNewMeals, withMeals } from '../src/lib/meals-visibility.ts'

const lunch = { name: 'Déjeuner', recipe: '', items: [] }
const dinner = { name: 'Dîner', recipe: '', items: [] }
const base = { nutrition: { meals: [lunch] } } as unknown as ProgramData

test('demande avant de montrer un repas nouveau ou modifié, pas pour un retrait ni une ligne vide', () => {
  assert.equal(showsNewMeals(base, base), false)
  assert.equal(showsNewMeals(withMeals(base, [lunch, dinner]), base), true)
  assert.equal(showsNewMeals(withMeals(base, [{ ...lunch, recipe: 'Bowl' }]), base), true)
  assert.equal(showsNewMeals(withMeals(base, []), base), false)
  assert.equal(showsNewMeals(withMeals(base, [lunch, { name: '', recipe: '', items: [] }]), base), false)
  assert.equal(showsNewMeals(base, null), true)
})
