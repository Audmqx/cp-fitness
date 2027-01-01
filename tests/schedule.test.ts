import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filledDays, scheduleItems, scheduleRows, WEEK_DAYS, withoutSessionLetters } from '../src/lib/schedule.ts'

const row = (day: string, description = 'x') => ({ day, description, color: '#111111' })

test('propose les sept jours sans rien enregistrer', () => {
  const rows = scheduleRows([])
  assert.deepEqual(rows.map((item) => item.day), WEEK_DAYS)
  assert.deepEqual(scheduleItems(rows), [])
})

test('garde toutes les lignes déjà saisies, dans l’ordre de la semaine', () => {
  const items = [row('Jour 1'), row('vendredi '), row('Lundi', 'matin'), row('Lundi', 'soir'), row('')]
  const rows = scheduleRows(items)
  assert.equal(rows.length, 10)
  assert.deepEqual(scheduleItems(rows), [items[2], items[3], items[1], items[0], items[4]])
})

test('le client ne voit pas un jour sans description', () => {
  assert.deepEqual(filledDays([row('Lundi', ' '), row('Mardi'), row('Jour 1', ''), row('', '')]), [row('Mardi'), row('Jour 1', '')])
  assert.deepEqual(filledDays(undefined), [])
})

test('retire les lettres des seuls noms par défaut', () => {
  assert.deepEqual(withoutSessionLetters(['Lundi A', 'Mercredi B', 'Vendredi C', 'Samedi D', '']), ['Lundi', 'Mercredi', 'Vendredi', 'Samedi D', ''])
})
