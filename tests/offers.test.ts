import assert from 'node:assert/strict'
import { test } from 'node:test'
import { IN_PERSON, ONLINE } from '../src/lib/offers.ts'

const euros = (text: string) => [...text.matchAll(/(\d+)\u00a0€/g)].map((match) => Number(match[1]))

test('le prix par séance affiché correspond au carnet de 10', () => {
  const [solo, duo, group] = IN_PERSON.map((offer) => euros(offer.secondPrice ?? ''))
  assert.equal(solo[0] / 10, solo[1])
  assert.equal(duo[0] / 10 / 2, duo[1])
  assert.equal(group[0] / 10, group[1])
})

test('le prix par mois affiché correspond à la formule de 3 mois, moins chère que le mois seul', () => {
  const followUp = ONLINE[1]
  const [total, perMonth, saving] = euros(followUp.secondPrice ?? '')
  assert.equal(total + saving, euros(followUp.price)[0] * 3)
  assert.equal(total / 3, perMonth)
  assert.ok(perMonth < euros(followUp.price)[0])
})
