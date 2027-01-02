import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { erasureDates, hasEnded, OLDEST_END_DAYS } from '../src/lib/coaching-end.ts'

test('dates d’effacement affichées au coach', () => {
  assert.deepEqual(erasureDates('2027-01-10', false), { health: '2027-04-11', account: '2028-01-11' })
  assert.deepEqual(erasureDates('2027-01-10', true), { health: null, account: '2027-04-11' })
  // Le 30 novembre, plus trois mois : fin février, puis le lendemain.
  assert.equal(erasureDates('2026-11-30', true).account, '2027-03-01')
  assert.equal(hasEnded('2027-01-10', new Date(2027, 0, 9, 23)), false)
  assert.equal(hasEnded('2027-01-10', new Date(2027, 0, 10)), true)
  assert.equal(hasEnded(null, new Date()), false)
})

test('mêmes durées sur le serveur', () => {
  const source = readFileSync(new URL('../backend/app/Services/Retention.php', import.meta.url), 'utf8')
  assert.match(source, /HEALTH_MONTHS = 3;/)
  assert.match(source, /ACCOUNT_MONTHS = 12;/)
  assert.match(source, /NO_FOLLOW_UP_MONTHS = 3;/)
  // Un jour de marge : l'appareil et le serveur peuvent ne pas être le même jour.
  assert.ok(Number(/OLDEST_END_DAYS = (\d+);/.exec(source)?.[1]) > OLDEST_END_DAYS)
})
