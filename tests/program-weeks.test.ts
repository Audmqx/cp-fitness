import assert from 'node:assert/strict'
import { test } from 'node:test'
import { positionText, programPosition } from '../src/lib/program-weeks.ts'

const phases = [{ label: 'Reprise', weeks: 2 }, { label: 'Force', weeks: 4 }]
const at = (day: string) => programPosition('2027-03-22', phases, new Date(`${day}T23:30:00`))

test('situe la semaine et la phase, changement d’heure compris', () => {
  assert.equal(positionText(at('2027-03-28')!), 'Semaine 1 sur 6 · Reprise')
  assert.equal(positionText(at('2027-03-29')!), 'Semaine 2 sur 6 · Reprise')
  assert.equal(positionText(at('2027-04-05')!), 'Semaine 3 sur 6 · Force')
  assert.equal(at('2027-05-02')?.state, 'during')
  assert.equal(positionText(at('2027-05-03')!), 'Programme terminé le 2 mai')
  assert.equal(positionText(at('2027-03-21')!), 'Début le 22 mars')
})

test('ne dit rien sans date de début ni durée', () => {
  assert.equal(programPosition(null, phases, new Date()), null)
  assert.equal(programPosition('2027-03-22', [{ label: 'x', weeks: 0 }], new Date()), null)
  assert.equal(programPosition('2027-03-22', [{ label: null as unknown as string, weeks: 1 }], new Date(2027, 2, 22))?.phase, '')
  assert.equal(programPosition('bientôt', phases, new Date()), null)
})
