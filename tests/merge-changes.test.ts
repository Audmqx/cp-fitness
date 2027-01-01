import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mergeChanges } from '../src/lib/merge-changes.ts'

const base = { sessions: ['A'], phases: [1], notes: 'x' }

test('réunit deux saisies qui ne se touchent pas', () => {
  const result = mergeChanges(base, { ...base, sessions: ['A', 'B'] }, { ...base, phases: [1, 2] })
  assert.deepEqual(result, { merged: { sessions: ['A', 'B'], phases: [1, 2], notes: 'x' }, conflicts: [], taken: ['phases'] })
})

test('signale la partie changée des deux côtés et garde ma saisie', () => {
  const result = mergeChanges(base, { ...base, notes: 'moi' }, { ...base, notes: 'autre', phases: [] })
  assert.deepEqual(result.conflicts, ['notes'])
  assert.deepEqual(result.merged, { sessions: ['A'], phases: [], notes: 'moi' })
  // La même modification des deux côtés n'est pas un conflit.
  assert.deepEqual(mergeChanges(base, { ...base, notes: 'y' }, { ...base, notes: 'y' }).conflicts, [])
})
