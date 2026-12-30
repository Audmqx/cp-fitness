import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advanceCountdown, secondsLeft, startCountdown } from '../src/lib/countdown.ts'

test('compte sur l’heure réelle, même si le téléphone est resté verrouillé', () => {
  const rest = startCountdown(120, 'Récup', 0, 0)
  assert.equal(secondsLeft(rest, 45_000), 75)
  assert.equal(advanceCountdown(rest, 119_000), rest)
  assert.equal(advanceCountdown(rest, 300_000), null)
})

test('enchaîne la préparation puis l’exercice', () => {
  const plank = startCountdown(30, 'Planche', 3, 0)
  const running = advanceCountdown(plank, 4_000)
  assert.equal(running?.phase, 'running')
  assert.equal(running && secondsLeft(running, 4_000), 29)
  assert.equal(advanceCountdown(plank, 40_000), null)
})
