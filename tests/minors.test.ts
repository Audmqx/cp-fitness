import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isMinor } from '../src/lib/minors.ts'

test('un client est mineur jusqu’à 17 ans compris', () => {
  assert.equal(isMinor(17), true)
  assert.equal(isMinor(18), false)
  assert.equal(isMinor(null), false)
  assert.equal(isMinor(0), false)
})
